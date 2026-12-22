'use client';
import { useLeague } from './LeagueProvider';
import { ident, whoLabel } from '../lib/ident.mjs';
import { raceHeadline, raceTable } from '../lib/playoff-race.mjs';

const pts = (n) => (n == null ? '–' : n.toFixed(2));

/** The fantasy title race: four teams, one running total over Weeks 15 to 17. Tops the home page in the playoffs. */
export default function PlayoffRace() {
  const { state } = useLeague();
  const t = raceTable(state.race, state.nfl);
  // A week that just kicked off has nothing to show until the first load lands.
  const loading = t.missing.length > 0 && !state.race;
  const { head, line } = loading ? { head: 'The title race', line: 'Loading scores.' } : raceHeadline(t, whoLabel);
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  return (
    <section className="race" aria-label="Championship race">
      <h2 className="verdict__head">{head}</h2>
      <p className="verdict__lead">{line}</p>
      <div className="tablewrap"><table>
        <thead><tr>
          <th><span className="hide-m">Place</span><span className="race__short" aria-hidden="true">#</span></th><th>Manager</th>
          {t.weeks.map((w) => <th key={w.week} className="r"><abbr title={`Week ${w.week}`}>{`Wk ${w.week}`}</abbr>{w.status === 'live' ? <span className="race__live">live</span> : null}</th>)}
          <th className="r">Total</th><th className="r hide-m">Behind</th>
        </tr></thead>
        <tbody>{t.rows.map((r) => (
          <tr key={r.who} className={r.who === me ? 'me' : ''}>
            <td className="rank">{(r.tied && t.started ? 'T' : '') + r.place}</td>
            <td><b>{whoLabel(r.who)}</b><span className="race__back">{r.back ? `${r.back.toFixed(2)} back` : t.started ? 'Leading' : ''}</span></td>
            {r.points.map((p, i) => <td key={i} className={'r num' + (p == null ? ' muted' : '')}>{pts(p)}</td>)}
            <td className="r num race__total">{pts(t.started ? r.total : null)}</td>
            <td className="r num hide-m">{r.back ? r.back.toFixed(2) : '–'}</td>
          </tr>))}</tbody>
      </table></div>
    </section>
  );
}
