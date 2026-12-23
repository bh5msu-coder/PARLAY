'use client';
import Fold from './Fold';
import InfoTip, { SmallSample } from './InfoTip';
import HitRateChart from './charts/HitRateChart';
import BetTypeChart from './charts/BetTypeChart';
import { whoLabel } from '../lib/ident.mjs';
import { hitRateOverTime, selectionStats, typePerformance, TYPE_NAMES } from '../lib/stats.mjs';
import { SEVERITY_ORDER } from '../lib/reconcile.mjs';

const pct = (m) => (m && m.n ? Math.round(m.rate * 100) + '%' : '–');

/** Selection level: charts plus a manager × bet-type matrix. */
export function SelectionCharts({ legs, sourceNote }) {
  const overTime = hitRateOverTime(legs);
  const types = typePerformance(legs);
  const rows = selectionStats(legs);
  const typeKeys = types.map((t) => t.type);
  return (
    <section className="card">
      <div className="card__head"><h2>Selections <InfoTip k="hitRate" label="hit rate" /></h2><span className="sub">{sourceNote}</span></div>
      <div className="card__body">
        <div className="two two--charts">
          <HitRateChart points={overTime} />
          <BetTypeChart rows={types} />
        </div>
        <Fold max={220}><div className="card__head card__head--flush"><h3 className="h3">By manager and bet type <InfoTip k="byType" label="bet-type breakdown" /></h3></div>
        <div className="tablewrap"><table>
          <thead><tr>
            <th>Manager</th>
            <th className="r">W–L <InfoTip k="record" label="record" /></th>
            <th className="r">Hit %</th>
            <th className="r hide-m">Streak <InfoTip k="streak" label="streak" /></th>
            {typeKeys.map((t) => <th key={t} className="r hide-m">{TYPE_NAMES[t] || t}</th>)}
            <th className="r hide-m">Night / day <InfoTip k="primetime" label="primetime split" /></th>
            <th className="r">Busts <InfoTip k="busts" label="bust attribution" /></th>
          </tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.who}>
              <td>{whoLabel(r.who)} <SmallSample n={r.hit.n} /></td>
              <td className="r num">{`${r.hit.won}–${r.hit.lost}` + (r.hit.open + r.hit.unknown ? ` (${r.hit.open + r.hit.unknown})` : '')}</td>
              <td className="r num">{pct(r.hit)}</td>
              <td className="r num hide-m">{`${r.streak.current} · best ${r.streak.best}`}</td>
              {typeKeys.map((t) => {
                const m = r.byType[t];
                return <td key={t} className="r num hide-m">{m && m.n ? `${pct(m)} (${m.n})` : '–'}</td>;
              })}
              <td className="r num hide-m">{`${r.primetime.prime.n ? pct(r.primetime.prime) + ' (' + r.primetime.prime.n + ')' : '–'} / ${r.primetime.day.n ? pct(r.primetime.day) + ' (' + r.primetime.day.n + ')' : '–'}`}</td>
              <td className="r num">{String(r.busts)}</td>
            </tr>))}</tbody>
        </table></div></Fold>
      </div>
    </section>
  );
}

/** Where data/bets.json and parlay-history.json disagree. Reported, never auto-fixed. */
export function DiscrepancyCard({ result }) {
  if (!result || !result.items.length) return null;
  const main = result.items.filter((i) => i.severity !== 'wording');
  const wording = result.items.filter((i) => i.severity === 'wording');
  const label = { money: 'Money', result: 'Result', pick: 'Pick' };
  return (
    <section className="card card--warn">
      <div className="card__head"><h2>Data discrepancies</h2><span className="sub">Weekly file vs history · for the commissioner</span></div>
      <div className="card__body">
        <ul className="discrepancies">
          {main.sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)).map((i, k) => (
            <li key={k}><span className={'pill pill--' + i.severity}>{label[i.severity] || i.severity}</span> {i.message}</li>))}
        </ul>
        {wording.length ? (
          <details>
            <summary>{`${wording.length} more differ only in wording (same pick, different label)`}</summary>
            <ul className="discrepancies">{wording.map((i, k) => <li key={k}>{i.message}</li>)}</ul>
          </details>) : null}
      </div>
    </section>
  );
}
