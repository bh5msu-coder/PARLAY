'use client';
import HitRateChart from './charts/HitRateChart';
import { RateBar, Section } from './Look';
import { bestTypeHead } from '../lib/headlines.mjs';
import { whoLabel } from '../lib/ident.mjs';
import { hitRateOverTime, selectionStats, typePerformance, TYPE_NAMES } from '../lib/stats.mjs';
import { SEVERITY_ORDER } from '../lib/reconcile.mjs';

const pct = (m) => (m && m.n ? Math.round(m.rate * 100) + '%' : '–');

/** Picks: hit rate by bet type, by week, and who hits what. */
export function SelectionCharts({ legs, me }) {
  const types = typePerformance(legs);
  const rows = selectionStats(legs);
  const settled = types.filter((t) => t.n).sort((a, b) => b.rate - a.rate);
  return (
    <>
      <Section title={bestTypeHead(types)} note="The upright line is 50%.">
        <div className="hstand"><div className="tablewrap"><table aria-label="Hit rate by bet type">
          <thead><tr><th>Bet type</th><th className="rate-cell"><span className="sr-only">Bar</span></th><th className="r">Hit rate</th><th className="r">Record</th></tr></thead>
          <tbody>{settled.map((t, i) => (
            <tr key={t.type}><td><b>{t.name}</b>{t.smallSample ? <span className="muted"> small sample</span> : null}</td><td className="rate-cell"><RateBar rate={t.rate} i={i} mark={0.5} /></td><td className="r bign">{pct(t)}</td><td className="r">{`${t.won}–${t.lost}`}</td></tr>))}</tbody>
        </table></div></div>
        <HitRateChart points={hitRateOverTime(legs)} title="Hit rate by week" />
      </Section>
      <Section title="Who hits what" note="Hit rate, with the number of picks in brackets. Most of these are small samples.">
        <div className="hstand"><div className="tablewrap tablewrap--wide" tabIndex={0} role="region" aria-label="Hit rate by manager and bet type"><table>
          <thead><tr><th>Manager</th>{types.map((t) => <th key={t.type} className="r">{TYPE_NAMES[t.type] || t.type}</th>)}<th className="r">Night</th><th className="r">Day</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.who} className={r.who === me ? 'me' : ''}>
              <td><b>{whoLabel(r.who)}</b></td>
              {[...types.map((t) => r.byType[t.type]), r.primetime.prime, r.primetime.day].map((m, i) => (
                <td key={i} className="r">{m && m.n ? <>{pct(m)} <span className="muted">{`(${m.n})`}</span></> : <span className="muted">–</span>}</td>))}
            </tr>))}</tbody>
        </table></div></div>
      </Section>
    </>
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
