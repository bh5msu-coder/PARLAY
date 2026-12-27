'use client';
import { useLeague } from './LeagueProvider';
import { ident, whoLabel } from '../lib/ident.mjs';
import { raceHeadline, raceTable } from '../lib/playoff-race.mjs';
import { fmtPts, ordinal } from '../lib/week-story.mjs';

/** The playoff scores: one card, on top of the home page from Week 15. Each team's weeks stack into one bar, and the
 *  gold line is the total to catch. It stays up after Week 17 as the final result. */
export default function PlayoffRace() {
  const { state } = useLeague();
  const t = raceTable(state.race, state.nfl);
  // A week that just kicked off has nothing to show until the first load lands.
  const loading = t.missing.length > 0 && !state.race;
  const { head, line } = loading ? { head: 'The title race', line: 'Loading scores.' } : raceHeadline(t, whoLabel);
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  const mine = t.rows.find((r) => r.who === me);
  const best = t.rows[0].total;
  const top = Math.max(best, 1) * 1.04;
  const left = t.started && best ? (best / top) * 100 + '%' : null;
  const mark = `${t.done ? 'Winning total' : 'To catch'} ${fmtPts(best)}`;
  const back = (r) => (r.back ? `${fmtPts(r.back)} back` : !t.started ? '' : r.tied ? 'Tied for first' : t.done ? 'Champion' : 'Leading');
  const share = () => {
    const rows = t.started ? t.rows.map((r) => `${r.place}. ${whoLabel(r.who)} ${fmtPts(r.total)}`) : t.rows.map((r) => whoLabel(r.who));
    window.open('https://wa.me/?text=' + encodeURIComponent([head, ...rows, window.location.origin + '/week'].join('\n')), '_blank');
  };
  return (
    <section className="race" aria-label="Playoff scores">
      <h2 className="race__head">{head}</h2>
      <p className="race__sub">{line}</p>
      {left ? <p className="race__key only-phone">{`${mark}, the gold line`}</p> : null}
      <table className="rt">
        <thead><tr><th><span className="sr-only">Place</span></th><th>Manager</th><th className="rt__lineh">{left ? <span style={{ left }}>{mark}</span> : null}</th><th className="r">Total</th>
          {t.weeks.map((w, i) => <th key={w.week} className="r rt__wk"><i className={'rseg rseg--' + i} />{`Week ${w.week}`}{w.status === 'live' ? <span className="rt__live">so far</span> : null}</th>)}
          <th><span className="sr-only">Behind</span></th></tr></thead>
        <tbody>{t.rows.map((r) => (
          <tr key={r.who} className={r.who === me ? 'me' : ''}>
            <td className="rt__place">{t.started ? r.place : r.seed}</td>
            <td className="rt__who">{whoLabel(r.who)}</td>
            <td className="rt__bar"><span className="rt__track">{r.points.map((p, i) => (p ? <i key={i} className={'rseg rseg--' + i} style={{ width: (p / top) * 100 + '%' }} /> : null))}</span>{left ? <b className="wb__line" style={{ left }} /> : null}</td>
            <td className="rt__total">{fmtPts(t.started ? r.total : null)}</td>
            {r.points.map((p, i) => <td key={i} className={'r rt__pt' + (p == null ? ' is-dim' : '')}><span className="only-phone"><i className={'rseg rseg--' + i} />{`Wk ${t.weeks[i].week}`}</span>{fmtPts(p)}</td>)}
            <td className={'r rt__back ' + (r.back || !t.started ? 'is-dim' : 'is-good')}>{back(r)}</td>
          </tr>))}</tbody>
      </table>
      <div className="race__foot">
        <button type="button" className="btn btn--big" onClick={share}>Share the race</button>
        {me ? <p>{mine ? (t.started ? `${whoLabel(me)} is ${mine.tied ? 'tied for ' : ''}${ordinal(mine.place)}${mine.back ? `, ${fmtPts(mine.back)} back` : ''}.` : `${whoLabel(me)} is in.`) : `${whoLabel(me)} is not in the playoffs this year.`}</p> : null}
      </div>
    </section>
  );
}
