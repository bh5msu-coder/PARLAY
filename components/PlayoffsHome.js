'use client';
import { useLeague } from './LeagueProvider';
import PlayoffRace from './PlayoffRace';
import ShortTable from './ShortTable';
import { FANTASY_SEASON } from '../lib/fantasy-season.mjs';
import { fmtMoney } from '../lib/format.mjs';
import { ident, whoLabel } from '../lib/ident.mjs';
import { parlaySummary } from '../lib/parlay-summary.mjs';

const points = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Home page once the parlays are done: the fantasy season on one side, the parlay season on the other. */
export default function PlayoffsHome({ looking, onLook }) {
  const store = useLeague();
  const { state } = store;
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  const p = parlaySummary(state.weeks, state.graded, state.config, (w) => store.weekPayers(w), whoLabel);
  return (
    <div className="halves">
      <div className="halves__side">
        <PlayoffRace />
        <section className="plain" aria-label="Season standings">
          <h2 className="plain__h">Season standings</h2>
          <ShortTable label="Season standings" head={<><th>Rank</th><th>Manager</th><th className="r">Record</th><th className="r">Points</th></>}
            rows={FANTASY_SEASON.rows.map((r, i) => (
              <tr key={r.who} className={r.who === me ? 'me' : ''}>
                <td className="rank">{i + 1}</td><td><b>{whoLabel(r.who)}</b></td>
                <td className="r num">{`${r.win}–${r.loss}`}</td><td className="r num">{points(r.points)}</td>
              </tr>))} />
        </section>
      </div>
      <div className="halves__side">
        <section className="plain plain--lead" aria-label="Parlay season">
          <h2 className="verdict__head">{p.head}</h2>
          <p className="verdict__lead">{p.line}</p>
          {p.ready ? (
            <ShortTable label="Parlay standings" head={<><th>Rank</th><th>Manager</th><th className="r">Record</th><th className="r">Hit</th></>}
              rows={p.rows.map((r) => (
                <tr key={r.who} className={r.who === me ? 'me' : ''}>
                  <td className="rank">{r.rank}</td><td><b>{whoLabel(r.who)}</b></td>
                  <td className="r num">{`${r.hit}–${r.miss}`}</td><td className="r num">{r.rate == null ? '–' : Math.round(r.rate * 100) + '%'}</td>
                </tr>))} />
          ) : null}
          {p.ready ? <p className="muted small">Ties go to the manager with fewer busts, same as Standings.</p> : null}
        </section>
        {p.ready ? (
          <section className="plain" aria-label="Parlay totals">
            <h2 className="plain__h">The parlay season</h2>
            <dl className="totals">{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{typeof v === 'number' ? fmtMoney(v) : v}</dd></div>)}</dl>
          </section>
        ) : null}
        <button type="button" className="btn btn--secondary halves__look" aria-expanded={looking} aria-controls="look-back" onClick={onLook}>{looking ? 'Hide the parlay weeks' : 'Look back at a week'}</button>
      </div>
    </div>
  );
}
