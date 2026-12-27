'use client';
import { useLeague } from './LeagueProvider';
import PlayoffRace from './PlayoffRace';
import { Answers, Facts, HowItWorks, PickYourself, SeasonTable } from './WeekHome';
import { fmtMoney } from '../lib/format.mjs';
import { ident, whoLabel } from '../lib/ident.mjs';
import { parlaySummary } from '../lib/parlay-summary.mjs';
import { LAST_PARLAY_WEEK } from '../lib/parlay-season.mjs';
import { raceOn } from '../lib/playoff-race.mjs';
import { finalTable } from '../lib/week-board.mjs';
import { ordinal } from '../lib/week-story.mjs';

const RULES = [
  ['Top four get in', 'Regular season finish decides who plays. After that everyone starts at zero.'],
  ['Three weeks, one total', 'Weeks 15, 16 and 17 are added together. The totals rank the four teams 1st to 4th.'],
  ['Skip the ESPN bracket', 'ESPN still shows matchups. The four teams voted for total points, so those do not count.'],
  [`Records stop at Week ${LAST_PARLAY_WEEK}`, 'No wins, median or parlay after that. Only the points count.'],
];

/** Home page once the regular season is over: the playoff card on top, then the season and the parlay, frozen at Week 14. */
export default function PlayoffsHome({ looking, onLook }) {
  const store = useLeague();
  const { state } = store;
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  const p = parlaySummary(state.weeks, state.graded, state.config, (w) => store.weekPayers(w), whoLabel);
  const bets = Object.fromEntries(p.rows.map((r) => [r.who, r]));
  const table = finalTable();
  const place = table.findIndex((r) => r.who === me);
  const mine = table[place];
  const bet = bets[me];
  const race = raceOn(state.nfl);
  return (
    <>
      {race ? <PlayoffRace /> : null}
      <section className="hsec" aria-label="Your season">
        <h2 className="hsec__h">{mine ? `${whoLabel(me)} finished ${ordinal(place + 1)}` : 'The regular season is done'}</h2>
        <p className="hsec__note">{`Regular season, final after Week ${LAST_PARLAY_WEEK}. Playoff scores do not change it.`}</p>
        {mine ? <Answers items={[
          { label: 'Record', big: `${mine.win}–${mine.loss}`, word: '', rest: `${mine.points.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} points over ${mine.weeks} weeks.` },
          { label: 'Where the wins came from', big: `${mine.matchups} + ${mine.medians}`, word: '', rest: `Beat the opponent ${mine.matchups} times and the median ${mine.medians} times.` },
          { label: 'On the parlay', big: bet ? `${bet.hit} of ${bet.hit + bet.miss}` : p.ready ? 'Sat out' : 'Grading', word: '', rest: bet ? `${bet.rate == null ? 0 : Math.round(bet.rate * 100)}% of legs hit, ranked ${bet.rank}.` : p.ready ? 'No legs counted this season.' : p.line },
        ]} /> : <PickYourself>Pick yourself to see your season.</PickYourself>}
      </section>
      <SeasonTable title="Final standings" rows={table} bets={bets} me={me} />
      <section className="hsec" aria-label="Parlay season">
        <h2 className="hsec__h">{p.head}</h2>
        <p className="hsec__note">{p.ready ? 'Every leg had to hit. Legs hit by manager, final for the season.' : p.line}</p>
        {p.ready ? <>
          <ul className="hits">{p.rows.map((r) => (
            <li key={r.who} className={r.who === me ? 'me' : ''}><b>{whoLabel(r.who)}</b><span className="hits__track"><i style={{ width: (r.rate || 0) * 100 + '%' }} /></span><span className="hits__n">{`${r.hit} of ${r.hit + r.miss}`}</span></li>))}</ul>
          <Facts items={p.facts.map(([k, v]) => [k, typeof v === 'number' ? fmtMoney(v) : v])} />
        </> : null}
        <button type="button" className="btn btn--secondary hsec__look" aria-expanded={looking} aria-controls="look-back" onClick={onLook}>{looking ? 'Hide the past weeks' : 'Look back at a week'}</button>
      </section>
      {race ? <HowItWorks title="How the playoffs work" items={RULES} /> : null}
    </>
  );
}
