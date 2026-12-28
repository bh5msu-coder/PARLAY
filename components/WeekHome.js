'use client';
import { useLeague } from './LeagueProvider';
import ShortTable from './ShortTable';
import { ident, whoLabel } from '../lib/ident.mjs';
import { LAST_PARLAY_WEEK } from '../lib/parlay-season.mjs';
import { fmtPts, legWord } from '../lib/week-story.mjs';

const TIX = { won: 'won', lost: 'lost', live: 'live', push: 'push', void: 'push' };
const mineCls = (who, me) => (who === me ? 'me' : '');

/** Shown until this phone knows who is looking. The header has the same picker. */
export function PickYourself({ children }) {
  const store = useLeague();
  return (
    <div className="pickme">
      <label htmlFor="home-who">{children}</label>
      <select id="home-who" value="" onChange={(e) => store.setYou(e.target.value)}>
        <option value="">Pick yourself</option>
        {ident.people.map((p) => <option key={p.id} value={p.name}>{whoLabel(p.name)}</option>)}
      </select>
    </div>
  );
}

/** Three short answers side by side: a label, a big line, and one sentence. */
export function Answers({ items }) {
  return (
    <div className="answers">{items.map((a) => (
      <div key={a.label} className="answer">
        <h3 className="answer__label">{a.label}</h3>
        <p className={'answer__big' + (a.big2 ? '' : ' answer__big--one')}><span className={a.big2 && a.word && !a.good ? 'is-dim' : ''}>{a.big}</span>
          {a.mid ? <span className="answer__mid">{a.mid}</span> : null}
          {a.big2 ? <span className={a.line ? 'is-line' : a.good || !a.word ? 'is-dim' : ''}>{a.big2}</span> : null}</p>
        <p className="answer__rest">{a.word ? <b className={a.good ? 'is-good' : 'is-dim'}>{a.word} </b> : null}{a.rest}</p>
      </div>))}</div>
  );
}

/** The regular season as a row of weeks. Three squares each: beat opponent, beat median, bet hit. Picks the week shown below. */
export function WeekStrip({ me, weeks, selected, onPick }) {
  const word = (v, yes, no) => (v == null ? '' : v ? yes : no);
  const Sq = ({ v }) => <span className={'sq' + (v == null ? ' sq--none' : v ? ' sq--on' : '')} />;
  return (
    <section className="hsec hsec--strip" aria-label="Season by week">
      <div className="strip__head"><h2 className="hsec__h3">{me ? `${whoLabel(me)}, week by week` : 'Week by week'}</h2>
        <p className="muted">{me ? 'Top to bottom: beat opponent, beat median, bet hit. Filled is a yes.' : 'Pick a week to see its scores and its ticket.'}</p></div>
      <div className="strip">{weeks.map((w) => (
        <button key={w.week} type="button" className="strip__wk" disabled={!w.open} aria-pressed={w.week === selected} onClick={() => onPick(w.week)}
          aria-label={[`Week ${w.week}`, word(w.beat, 'won', 'lost'), word(w.above, 'above median', 'below median'), word(w.bet, 'bet hit', 'bet missed')].filter(Boolean).join(', ')}>
          <span className="strip__n">{w.week}</span>
          {me ? <><Sq v={w.beat} /><Sq v={w.above} /><Sq v={w.bet} /></> : null}
        </button>))}</div>
    </section>
  );
}

/** Every matchup with each manager's pick on the same row. The upright line is the week's median.
 *  `legs` maps a manager to { label, state } (state 'in' while picks are open). Before kickoff the bars are season averages. */
export function WeekBoard({ week, status, board, legs, me, table, usual, open, hasTicket }) {
  const before = status === 'upcoming' || !board.scored;
  const rec = (who) => (table || []).find((t) => t.who === who);
  const value = (r) => { if (!before) return r.points; const t = rec(r.who); return t ? t.points / t.weeks : null; };
  const line = before ? usual : board.median;
  const top = Math.max(1, ...board.rows.map((r) => value(r) || 0), line || 0) * 1.04;
  const first = (board.rows.find((r) => r.who === me) || {}).pair;
  const rows = board.rows.slice().sort((a, b) => (a.pair === first ? -1 : a.pair) - (b.pair === first ? -1 : b.pair));
  const left = line == null ? null : (line / top) * 100 + '%';
  const live = status === 'live';
  const title = before ? `Week ${week} matchups` : live ? `Week ${week} right now` : hasTicket ? `Week ${week} scores and picks` : `Week ${week} scores`;
  const lineLabel = line == null ? '' : `${before ? 'Usual median' : 'Median'} ${fmtPts(line)}`;
  return (
    <section className="hsec" aria-label={title}>
      <h2 className="hsec__h">{title}</h2>
      <p className="hsec__note">{before ? 'Bars are season averages until the games start. Each pair plays each other.' : live ? 'Each pair plays each other. Past the upright line is a second win.' : 'Each pair played each other. Past the upright line is a second win.'}</p>
      <table className="wb">
        <thead><tr><th>Manager</th><th className="wb__lineh">{left ? <span style={{ left }}>{lineLabel}</span> : null}</th><th className="r">{before ? 'Average' : 'Points'}</th><th className="wb__opp">{before ? 'Record' : 'Matchup'}</th><th>Median</th><th>Pick</th><th>Bet</th></tr></thead>
        <tbody>{rows.map((r, i) => {
          const v = value(r);
          const t = rec(r.who);
          const leg = legs[r.who];
          const up = v != null && line != null && v > line;
          const tied = !before && r.points === r.oppPoints;
          const sits = (ident.person(r.who) || {}).abstain;
          return (
            <tr key={r.who} className={[i % 2 ? 'wb--b' : 'wb--a', mineCls(r.who, me)].filter(Boolean).join(' ')}>
              <td className="wb__who">{whoLabel(r.who)}</td>
              <td className="wb__bar"><span className="wb__track"><i className={up ? 'is-up' : ''} style={{ transform: `scaleX(${(v || 0) / top})` }} /></span>{left ? <b className="wb__line" style={{ left }} /> : null}</td>
              <td className="wb__pts">{fmtPts(v)}</td>
              <td className={'wb__opp ' + (!before && r.beat ? 'is-good' : 'is-dim')}>{before ? (t ? `${t.win}–${t.loss}` : '0–0') : tied ? 'Tied' : live ? (r.beat ? 'Ahead' : 'Behind') : r.beat ? 'Won' : 'Lost'}</td>
              <td className={'wb__med ' + (!before && r.above ? 'is-good' : 'is-dim')}>{before ? (t ? `${t.medians} of ${t.weeks}` : '–') : r.above ? 'Above' : 'Below'}</td>
              <td className="wb__pick">{leg ? leg.label : sits ? 'Sits out' : open ? 'No pick yet' : hasTicket ? 'No leg' : 'No ticket'}</td>
              <td className={'wb__bet ' + (leg && (leg.state === 'won' || leg.state === 'in') ? 'is-good' : 'is-dim')}>{leg ? (leg.state === 'in' ? 'In' : legWord(leg.state)) : open && !sits ? 'Waiting' : ''}</td>
            </tr>);
        })}</tbody>
      </table>
    </section>
  );
}

/** The ticket as a tape: one box per leg, or per manager while picks are open. */
export function TicketTape({ title, slots, facts }) {
  return (
    <section className="hsec" aria-label="Ticket">
      <h2 className="hsec__h">{title}</h2>
      <ul className="tix">{slots.map((s, i) => (
        <li key={s.who + i}><span className={'tix__box tix__box--' + (s.state === 'in' ? 'in' : TIX[s.state] || 'open')} /><b>{whoLabel(s.who)}</b><span className={s.state === 'won' || s.state === 'in' ? 'is-good' : 'is-dim'}>{s.state === 'in' ? 'In' : s.state === 'waiting' ? 'Waiting' : legWord(s.state)}</span></li>))}</ul>
      <Facts items={facts} />
    </section>
  );
}

export function Facts({ items }) {
  return <dl className="hfacts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}

/** The fantasy table with the parlay beside it. `bets` maps a manager to { hit, miss }. */
export function SeasonTable({ title, note, rows, bets, me }) {
  return (
    <section className="hsec" aria-label={title}>
      <h2 className="hsec__h">{title}</h2>
      {note ? <p className="hsec__note">{note}</p> : null}
      <div className="hstand"><ShortTable label={title} head={<><th>Rank</th><th>Manager</th><th className="r">Record</th><th className="r hide-m">Matchups won</th><th className="r hide-m">Beat median</th><th className="r">Points</th><th className="r">Bets hit</th></>}
        rows={rows.map((t, i) => {
          const b = bets[t.who];
          return (
            <tr key={t.who} className={mineCls(t.who, me)}>
              <td className="rank">{i + 1}</td><td><b>{whoLabel(t.who)}</b></td><td className="r"><b>{`${t.win}–${t.loss}`}</b></td>
              <td className="r hide-m">{t.matchups}</td><td className="r hide-m">{t.medians}</td><td className="r">{fmtPts(t.points)}</td>
              <td className="r">{b && b.hit + b.miss ? `${b.hit} of ${b.hit + b.miss}` : '–'}</td>
            </tr>);
        })} /></div>
    </section>
  );
}

export function HowItWorks({ title, items, foot }) {
  return (
    <section className="hsec" aria-label={title}>
      <h2 className="hsec__h">{title}</h2>
      <div className="how">{items.map(([h, p]) => <div key={h}><h3>{h}</h3><p>{p}</p></div>)}</div>
      {foot ? <p className="hsec__note how__foot">{foot}</p> : null}
    </section>
  );
}

export function WeekRules() {
  return (
    <HowItWorks title="How a week works" foot={`The parlay runs Weeks 1 to ${LAST_PARLAY_WEEK}. The playoffs have no ticket.`} items={[
      ['Two results each week', 'Beat your opponent for one win. Finish in the top six scores, above the week’s median, for a second.'],
      ['One pick each', `Eleven managers put one leg on the same ticket. ${whoLabel('Kyle Heller')} sits out.`],
      ['Every leg has to hit', 'One miss busts the ticket. A cashed ticket is split in person.'],
      ['Low score buys the ticket', `Last place in fantasy pays the next week’s $10. If that is ${whoLabel('Kyle Heller')}, the next lowest score pays.`],
    ]} />
  );
}
