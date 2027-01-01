'use client';
import { useLeague } from './LeagueProvider';
import { ChampionTrophy, Roll, useSwap } from './Look';
import { ident, whoLabel } from '../lib/ident.mjs';
import { PLAYOFF_RACE, raceHeadline, raceRule, raceTable, raceTrophy } from '../lib/playoff-race.mjs';
import { fmtPts, ordinal } from '../lib/week-story.mjs';

/** The playoff scores, open on the page, on top of the home page from Week 15. Each team's weeks stack into one bar, a
 *  thin line runs from it to the upright mark (the total to catch), and the gap is the biggest number in the row.
 *  It stays up after Week 17 as the final result, with the recent champions. */
export default function PlayoffRace() {
  const { state } = useLeague();
  const t = raceTable(state.race, state.nfl);
  // Until the first load lands, some weeks are missing and the order would be wrong. The rows hold their space, unseen.
  const loading = t.missing.length > 0 && !state.race;
  const swap = useSwap(loading ? null : t.rows.map((r) => r.who).join('|'));
  const { head, line } = loading ? { head: 'The title race', line: `Loading scores. ${raceRule(t)}` } : raceHeadline(t, whoLabel);
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  const mine = t.rows.find((r) => r.who === me);
  const best = t.rows[0].total;
  const top = Math.max(best, 1) * 1.06;
  const left = t.started && best ? (best / top) * 100 + '%' : null;
  const mark = `${t.done ? 'Winning total' : 'To catch'} ${fmtPts(best)}`;
  const winners = t.done ? t.rows.filter((r) => r.place === 1) : [];
  const trophy = raceTrophy(t);
  const past = ((ident.lore && ident.lore.champions) || []).filter((c) => c.year < PLAYOFF_RACE.season).slice(-3);
  const gap = (r) => (r.back ? <><b className="rt__gap"><Roll>{fmtPts(r.back)}</Roll></b> back</> : !t.started ? '' : r.tied ? 'Tied for first' : t.done ? 'Champion' : 'Leading');
  const you = !me ? '' : !mine ? `${whoLabel(me)} is not in the playoffs this year.`
    : t.started ? `${whoLabel(me)} is ${mine.tied ? 'tied for ' : ''}${ordinal(mine.place)}${mine.back ? `, ${fmtPts(mine.back)} back` : ''}.` : `${whoLabel(me)} is in.`;
  const share = () => {
    const rows = t.started ? t.rows.map((r) => `${r.place}. ${whoLabel(r.who)} ${fmtPts(r.total)}`) : t.rows.map((r) => whoLabel(r.who));
    window.open('https://wa.me/?text=' + encodeURIComponent([head, ...rows, window.location.origin + '/week'].join('\n')), '_blank');
  };
  return (
    <section className="race" aria-label="Playoff scores">
      <div className={trophy ? 'race__final' : undefined}>
        {trophy ? <ChampionTrophy id={'hp_champ_' + PLAYOFF_RACE.season} still={trophy.still} turn={trophy.turn} alt={`The ${PLAYOFF_RACE.season} champion trophy: the league shield in gold`} /> : null}
        <div>
          <h2 className="lead__h lead__h--race">{head}</h2>
          <p className="lead__p">{line}</p>
          {you ? <p className="lead__you">{loading ? '\u00a0' : you}</p> : null}
          <button type="button" className="btn btn--big race__share" onClick={share} disabled={loading}>{t.done ? 'Share the final' : 'Share the race'}</button>
        </div>
      </div>
      {winners.length === 1 ? (
        <ol className="champs champs--short" aria-label="Recent champions">
          {past.map((c) => <li key={c.year}><span>{c.year}</span><b>{whoLabel(c.owner)}</b></li>)}
          <li><span>{PLAYOFF_RACE.season}</span><b className="is-title">{whoLabel(winners[0].who)}</b></li>
        </ol>) : null}
      {left ? <p className="race__key only-phone">{loading ? '\u00a0' : `${mark}, the upright line`}</p> : null}
      <table key={loading ? 'wait' : 'race'} className={'rt' + (t.started ? '' : ' rt--pre') + (loading ? ' rt--wait' : '')} aria-hidden={loading || undefined}>
        <thead><tr><th><span className="sr-only">Place</span></th><th>Manager</th><th className="rt__lineh">{left ? <span style={{ left }}>{mark}</span> : null}</th>
          <th className="r">{t.started ? 'Behind' : <span className="sr-only">Behind</span>}</th><th className="r">Total</th>
          {t.weeks.map((w, i) => <th key={w.week} className="r rt__wk"><i className={'rseg rseg--' + i} />{`Week ${w.week}`}{w.status === 'live' ? <span className="rt__live">so far</span> : null}</th>)}</tr></thead>
        <tbody>{t.rows.map((r) => (
          <tr key={r.who} ref={swap(r.who)} className={r.who === me ? 'me' : ''}>
            <td className="rt__place">{t.started ? r.place : r.seed}</td>
            <td className="rt__who">{whoLabel(r.who)}</td>
            <td className="rt__bar"><span className="rt__track">{r.points.map((p, i) => (p ? <i key={i} className={'rseg rseg--' + i} style={{ width: (p / top) * 100 + '%' }} /> : null))}{r.back ? <i className="rt__short" style={{ width: (r.back / top) * 100 + '%' }} /> : null}</span>{left ? <b className="wb__line" style={{ left }} /> : null}</td>
            <td className={'r rt__back ' + (r.back || !t.started ? 'is-dim' : t.done ? 'is-title' : 'is-good')}>{gap(r)}</td>
            <td className="r rt__total"><Roll>{fmtPts(t.started ? r.total : null)}</Roll></td>
            {r.points.map((p, i) => <td key={i} className={'r rt__pt' + (p == null ? ' is-dim' : '')}><span className="only-phone"><i className={'rseg rseg--' + i} />{`Wk ${t.weeks[i].week}`}</span>{fmtPts(p)}</td>)}
          </tr>))}</tbody>
      </table>
    </section>
  );
}
