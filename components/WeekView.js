'use client';
import Link from 'next/link';
import { useState } from 'react';
import { weekShareText } from '../lib/share-card.mjs';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { ScoreNotice } from './Skeletons';
import { scoreNotice } from '../lib/load-status.mjs';
import { StatusBadge } from './ui';
import { fmtMoney, fmtOdds } from '../lib/format.mjs';
import { ident, sitHandle, whoLabel } from '../lib/ident.mjs';
import { summarizeParlay } from '../lib/weeks.mjs';
import { weekStates, weekMoney } from '../lib/model.mjs';
import { rule } from '../lib/rules.mjs';
import InfoTip from './InfoTip';
import { payerShare } from '../lib/league-store.mjs';
import { buildRecap } from '../lib/recap.mjs';
import { weeklyLegs, weeklyTickets } from '../lib/stats.mjs';
import { SUPABASE_URL, toast } from '../lib/clients.mjs';
import { isSlipUrl } from '../lib/slip-proof.mjs';
import { DEFAULT_CHAT_URL } from '../lib/pick-form.mjs';
import SweatBar from './SweatBar';
import PickChanges from './PickChanges';
import TicketImageButton from './TicketImageButton';
import QuickPick from './QuickPick';
import PlayoffsHome from './PlayoffsHome';
import { Answers, PickYourself, SeasonTable, TicketTape, WeekBoard, WeekRules, WeekStrip } from './WeekHome';
import { computeStandings, seasonRecord } from '../lib/standings.mjs';
import { raceWeekStatus } from '../lib/playoff-race.mjs';
import { finalTable, finishedWeeks, seasonTable, weekBoard } from '../lib/week-board.mjs';
import { weekStory } from '../lib/week-story.mjs';
import { isParlayWeek, LAST_PARLAY_WEEK, parlaySeasonOver } from '../lib/parlay-season.mjs';

const TONE = { won: 'win', lost: 'loss', live: 'live', push: 'push' };

/** Names for a sentence: "A, B and C", or the first `max` and "+N more". */
function nameList(names, max = 4) {
  const shown = names.slice(0, max).map((x) => whoLabel(x));
  const more = names.length - shown.length;
  if (more > 0) return shown.join(', ') + ` +${more} more`;
  return shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : shown.join('');
}

function myName(state) {
  let who = (state.pick.form && state.pick.form.who) || '';
  if (!who) { try { who = localStorage.getItem('hp_who') || ''; } catch (e) { who = ''; } }
  return who ? ident.canonical(who) : '';
}

/** The top of the week: your fantasy result and the ticket in two lines, then three short answers and the one button. */
function WeekTop({ store, week, story, note, open, mine, stats, recap, ask }) {
  const { state } = store;
  const share = () => {
    const url = window.location.origin + '/week';
    const chat = '\n\nHolm chat: ' + (state.config.chat || DEFAULT_CHAT_URL);
    const text = recap && recap.settled ? recap.text + chat : weekShareText({ week: week.week, status: `${story.second} ${stats}`.trim(), odds: open ? '' : week.odds, url });
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  const copy = async () => { try { await navigator.clipboard.writeText(recap.text); toast('Recap copied'); } catch (e) { toast('Copy failed'); } };
  const pick = () => {
    state.pick.boardOpen = true; store.emit();
    setTimeout(() => { const el = document.getElementById('pick'); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
  };
  return (
    <section className="htop" aria-label={`Week ${week.week}`}>
      <h2 className="htop__head"><span>{story.first}</span> <span>{story.second}</span></h2>
      <p className="htop__sub">{note}</p>
      {ask ? <PickYourself>Pick yourself to see your matchup and your leg.</PickYourself> : null}
      {story.answers.length ? <Answers items={story.answers} /> : null}
      <div className="htop__actions">
        {open ? <button className="btn btn--big" type="button" onClick={pick}>{mine ? 'Change my pick' : 'Make my pick'}</button> : null}
        <button className={open ? 'btn btn--secondary' : 'btn btn--big'} type="button" onClick={share}>{recap && recap.settled ? 'Share recap' : 'Share to WhatsApp'}</button>
        {recap && recap.settled ? <button className="btn btn--secondary" type="button" onClick={copy}>Copy recap</button> : null}
      </div>
    </section>
  );
}

const TICKET_TEXT = {
  proposed: 'Proposed — not placed at a sportsbook',
  placed: 'Placed at a sportsbook',
  settled: 'Placed and settled',
};

/** One list of plain facts about the ticket and the money, read top to bottom.
 *  Ticket placed, picks saved and who owes are separate facts; none implies another. */
function TicketFacts({ store, week, savedRows, need, pending, s, statusEl, gradeNote }) {
  const { state } = store;
  const config = state.config;
  const st = weekStates(week, savedRows);
  const proof = 'Proof of placement: ' + rule(config, 'placementProof').text.charAt(0).toLowerCase() + rule(config, 'placementProof').text.slice(1);
  const t = st.ticket;
  const placed = t.state !== 'proposed';
  const slip = week.slip && isSlipUrl(SUPABASE_URL, week.slip.url) ? week.slip : null;
  const payers = store.weekPayers(week);
  const legs = week.legs || [];
  const split = rule(config, 'payoutSplit');
  const stake = week.stake || 10;
  const sits = (config.abstain || []).length ? config.abstain.map((x) => sitHandle(x)).join(', ') + ' sits' : '';
  const rows = [];
  rows.push(['Ticket', <><span className="info-inline"><InfoTip k="ticketState" label="ticket state" /></span>{week.missed ? 'Not placed. Never submitted' : TICKET_TEXT[t.state] || t.state}</>,
    [t.evidence, placed || week.missed ? '' : proof, week.placedBy && placed ? `Placed by ${whoLabel(week.placedBy)}` : ''].filter(Boolean).join(' · ')]);
  rows.push([placed ? 'On the ticket' : 'Picks saved', `${st.picksSaved} / ${need}`, [placed ? 'Legs on the placed slip' : 'A saved pick is not a bet', sits].filter(Boolean).join(' · ')]);
  rows.push(['Owes this week', payers.length
    ? <span className="paychips">{payers.map((p) => <span key={p} className="pill pill--open">{`${whoLabel(p)} owes ${fmtMoney(payerShare(stake, payers.length))}`}</span>)}</span>
    : 'Payer not set yet', store.weekPayerNote(week)]);
  if (!week.missed && !pending) {
    rows.push(['Parlay odds', <span className="num">{fmtOdds(week.odds)}</span>, `${fmtMoney(stake)} stake · ${legs.length} legs`]);
    rows.push([<>Hypothetical payout <InfoTip k="hypothetical" label="hypothetical payout" /></>, <span className="num">{fmtMoney(week.toPay)}</span>,
      week.toPay === '' || week.toPay == null ? '' : split.decided ? `If every leg hits · ${split.value === 'in-person' ? 'split in person' : 'split ' + split.value}` : 'If every leg hits · split not decided']);
    rows.push(['Result', statusEl, gradeNote]);
  }
  rows.push(['Season parlays', <span className="num">{seasonRecord(state.weeks, state.graded)}</span>, 'Cashed – busted']);
  return (
    <section className="card" aria-label="Ticket and money">
      <div className="card__head"><h2>Ticket and money</h2>{s ? <span className="sub">{`${s.won + s.lost + s.pushes} of ${s.total} legs settled`}</span> : null}</div>
      <dl className="facts">
        {rows.map(([k, v, note], i) => (
          <div key={i} className="facts__row">
            <dt>{k}</dt>
            <dd><span className="facts__v">{v}</span>{note ? <span className="facts__note">{note}</span> : null}</dd>
          </div>
        ))}
      </dl>
      {slip ? <div className="card__body"><a className="slipthumb" href={slip.url} target="_blank" rel="noreferrer"><img src={slip.url} alt={`Week ${week.week} bet slip`} loading="lazy" /><span className="small">Slip photo · tap to open</span></a></div> : null}
    </section>
  );
}

const TYPE_LABEL = { ml: 'Moneyline', spread: 'Spread', total: 'Total', player: 'Player prop', tbd: 'Not posted' };

function LegRow({ g, week, dead, you }) {
  const leg = g.leg;
  const typeLabel = TYPE_LABEL[leg.type] || leg.type;
  const game = (leg.game || []).filter(Boolean).join(' at ');
  const inGroup = leg.group && week.groups && week.groups[leg.group];
  const showCur = g.current != null && (g.state === 'live' || g.state === 'won' || g.state === 'lost')
    && !String(g.detail || '').includes(String(g.current));
  return (
    <li className={'leg' + (dead && g.state !== 'won' && g.state !== 'lost' && g.state !== 'push' ? ' leg--dead' : '') + (you && leg.who === you ? ' leg--me' : '')}>
      <span className="leg__who">{whoLabel(leg.who)}{you && leg.who === you ? <span className="pill pill--you">You</span> : null}</span>
      <div>
        <div className="leg__pick">{leg.label || ''}</div>
        <div className="leg__market">{game ? `${typeLabel} · ${game}` : typeLabel}</div>
      </div>
      <div className="leg__game">
        {g.detail ? <span>{g.detail}</span> : null}
        {showCur ? <span className="cur">{String(g.current)}</span> : null}
      </div>
      <div className="leg__right">
        <span className="leg__odds num">{inGroup ? 'SGP' : fmtOdds(leg.odds)}</span>
        <StatusBadge state={g.state} />
      </div>
    </li>
  );
}

export default function WeekView() {
  const store = useLeague();
  const { state } = store;
  const [looking, setLooking] = useState(false);
  if (!state.ready) return <Page title="This week’s parlay" skeleton="week" home />;
  const n = state.selectedWeek || (state.nfl && state.nfl.active);
  const over = parlaySeasonOver(state.nfl);
  // A finished week with no ticket on file still has its fantasy scores.
  const noFile = n && !store.weekRecord(n) && isParlayWeek(n) && finishedWeeks(state.nfl).includes(n) ? { week: n, legs: [], missed: true, noFile: true } : null;
  const week = (n && store.weekRecord(n)) || noFile || (state.weeks.length ? state.weeks[state.weeks.length - 1] : null);
  if (!week) {
    return (
      <Page title="No tickets yet" sub="The commissioner adds the first week from the Commissioner tab." home>
        <div className="card"><div className="empty">No weeks yet. The commissioner adds the first one. <Link href="/commissioner">Add a week</Link></div></div>
      </Page>
    );
  }
  const gr = state.graded[week.week];
  const legs = week.legs || [];
  const pending = !week.missed && (!!week.pendingTicket || !legs.length);
  const participants = legs.length || (state.config.roster || []).length || 11;
  const money = weekMoney(week);
  const savedRows = state.pick.week === week.week ? state.pick.rows : null;
  const payers = store.weekPayers(week);
  const kick = store.weekKickNote(week.week);
  const s = gr ? gr.summary : null;
  const hold = week.results === 'unknown' || week.results === 'pending';

  let statusEl;
  if (pending && !s) statusEl = <span className="status status--pending">Waiting on the ticket</span>;
  else if (!s) statusEl = <span className="status status--pending">Loading scores</span>;
  else if (s.state === 'busted') statusEl = <span className="status status--lost">{`Busted · killed by ${s.killers.map((k) => whoLabel(k)).join(', ')}`}</span>;
  else if (s.state === 'cashed') statusEl = <span className="status status--won">{money.recorded.payouts ? `Cashed · ${fmtMoney(money.recorded.payouts)} paid` : `Cashed · slip said ${fmtMoney(week.toPay)} (hypothetical until a payout is recorded)`}</span>;
  else if (hold) statusEl = <span className="status status--unknown">{`Unknown · ${s.pending} of ${s.total} not graded`}</span>;
  else statusEl = <span className={'status status--' + (s.live ? 'live' : 'pending')}>{`${s.state === 'live' ? 'Live' : 'Open'} · ${s.won} of ${s.total} hit`}</span>;
  const gradeNote = gr && gr.fetchedAt ? 'Updated ' + new Date(gr.fetchedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : hold ? 'Results not recorded' : gr && gr.fromLock ? 'Recorded result' : '';

  // Settled weeks carry their recap in the verdict (and its share), from recorded results only.
  const recap = s && (s.state === 'busted' || s.state === 'cashed')
    ? buildRecap(Object.assign({}, weeklyTickets([week], state.graded)[0], { legs: weeklyLegs([week], state.graded) }), 'recorded results')
    : null;

  // legs, with same-game parlays grouped under a header row
  const dead = s && s.state === 'busted';
  const graded = gr ? gr.graded : legs.map((leg) => ({ leg, state: 'pending', detail: 'Loading…' }));
  const groups = week.groups || {};
  const done = new Set();
  const rows = [];
  for (const g of graded) {
    const gid = g.leg.group;
    if (gid && groups[gid] && !done.has(gid)) {
      done.add(gid);
      const members = graded.filter((x) => x.leg.group === gid);
      const gs = summarizeParlay(members);
      rows.push(
        <li key={'g-' + gid} className="leg leg--group">
          <span className="label">{groups[gid].label || 'Same-game parlay'}</span>
          <span className="muted" style={{ fontSize: 13 }}>Same-game parlay, priced as one leg</span>
          <span className="muted" style={{ fontSize: 13 }}>{(members[0].leg.game || []).join(' at ')}</span>
          <span className="num leg__odds" style={{ textAlign: 'right' }}>{fmtOdds(groups[gid].odds)}</span>
          <span style={{ textAlign: 'right' }}><StatusBadge state={gs.state === 'busted' ? 'lost' : gs.state === 'cashed' ? 'won' : gs.live ? 'live' : 'pending'} /></span>
        </li>);
      members.forEach((m, i) => rows.push(<LegRow key={'g-' + gid + '-' + (m.leg.id || i)} g={m} week={week} dead={dead} you={state.config.you} />));
    } else if (!gid || !groups[gid]) {
      rows.push(<LegRow key={g.leg.id || 'leg-' + rows.length} g={g} week={week} dead={dead} you={state.config.you} />);
    }
  }

  // A week the commissioner marked as never placed: no live ticket, no legs to sweat. Say so plainly.
  const missed = week.missed ? week.noFile ? <></> : (
      <>
        <section className="card">
          <div className="card__head"><h2>No ticket this week</h2><span className="status status--unknown">Not placed</span></div>
          <div className="card__body"><p>{`The Week ${week.week} parlay was never submitted to a sportsbook, so there is nothing to grade or pay out.`}</p></div>
        </section>
        {legs.length ? (
          <section className="card">
            <div className="card__head"><h2>Picks that week</h2><span className="sub">Never bet</span></div>
            <ol className="legs">{legs.map((l, i) => <li key={l.id || i} className="leg"><span className="label">{whoLabel(l.who)}</span><span>{l.label}</span></li>)}</ol>
          </section>) : null}
        <TicketFacts store={store} week={week} savedRows={null} need={participants} pending={false} s={null} />
      </>
  ) : null;

  // The fantasy side of the same week.
  const me = myName(state);
  const status = raceWeekStatus(week.week, state.nfl);
  const board = weekBoard(store.fantasyGames(week.week));
  const boards = finishedWeeks(state.nfl).map((w) => ({ week: w, board: weekBoard(store.fantasyGames(w)) }));
  const before = boards.filter((b) => b.week < week.week && b.board && b.board.scored).map((b) => b.board);
  const tableBefore = seasonTable(before);
  const usual = before.length ? before.reduce((a, b) => a + b.median, 0) / before.length : null;
  const pickOpen = pending && state.pick.week === week.week;
  const picks = pickOpen ? state.pick.rows || [] : [];
  const roster = (state.config.roster || []).map((x) => ident.canonical(x));
  const legOf = {};
  if (pending) for (const r of picks) legOf[ident.canonical(r.who)] = { label: (r.leg && r.leg.label) || 'Saved', state: 'in' };
  else if (!week.missed) for (const g of graded) {
    const who = ident.canonical(g.leg.who);
    legOf[who] = { label: g.leg.label || '', state: g.state === 'pending' && (hold || g.detail === 'Loading…') ? (hold ? 'unknown' : 'pending') : g.state };
  }
  const waiting = roster.filter((x) => !legOf[x]);
  const stake = week.stake || 10;
  const payLine = payers.length > 1 ? `${nameList(payers)} split the ${fmtMoney(stake)}.` : payers.length ? `${whoLabel(payers[0])} pays the ${fmtMoney(stake)}.` : `${fmtMoney(stake)} stake. The payer is not set yet.`;
  const settled = s && (s.state === 'busted' || s.state === 'cashed');
  const phase = week.missed ? 'none' : pending ? 'open' : settled ? s.state : hold && status === 'final' ? 'unrecorded' : s && (s.live || s.won + s.lost) ? 'live' : 'in';
  const person = me ? ident.person(me) : null;
  const story = weekStory({
    week: week.week, status, board, me, table: tableBefore, usual, label: whoLabel,
    ticket: { phase, noFile: !!week.noFile, left: s ? s.pending + s.live : 0, won: s ? s.won : 0, total: s ? s.total : legs.length, inCount: Math.max(0, participants - waiting.length), need: participants, stakeLine: payLine,
      sitsOut: !!(person && person.abstain), mine: me && legOf[me] ? { label: legOf[me].label, state: pending ? '' : legOf[me].state } : null },
  });
  const clock = state.nfl && state.nfl.active === week.week ? state.nfl : null;
  const note = [`Week ${week.week}${status === 'final' ? ', final' : status === 'live' ? ', being played now' : ''}.`,
    pending && !over ? (clock && clock.firstKickLabel ? `Picks lock at first kick, ${clock.firstKickLabel}.` : 'Picks lock at kickoff.') : '',
    pending && waiting.length ? `Waiting on ${nameList(waiting)}.` : ''].filter(Boolean).join(' ');
  const weeksStrip = Array.from({ length: LAST_PARLAY_WEEK }, (_, i) => i + 1).map((w) => {
    const b = (boards.find((x) => x.week === w) || {}).board;
    const row = b && b.scored && me ? b.rows.find((r) => r.who === me) : null;
    const g = state.graded[w] ? state.graded[w].graded.find((x) => ident.canonical(x.leg.who) === me) : null;
    return { week: w, open: !!store.weekRecord(w) || boards.some((x) => x.week === w), beat: row ? row.beat : null, above: row ? row.above : null, bet: g && (g.state === 'won' || g.state === 'lost') ? g.state === 'won' : null };
  });
  const missedBy = (graded || []).filter((g) => g.state === 'lost').map((g) => ident.canonical(g.leg.who));
  const strip = <WeekStrip me={me} weeks={weeksStrip} selected={week.week} onPick={(w) => store.selectWeek(w)} />;

  const detail = (
    <>
      <WeekTop store={store} week={week} story={story} note={note} open={pickOpen} mine={!!(me && legOf[me])} stats={pending ? payLine : ''} recap={recap} ask={!me} />
      {pending || week.missed ? null : <SweatBar graded={graded} />}

      {pending && state.pick.week === week.week ? <QuickPick /> : null}

      {savedRows ? <PickChanges week={week.week} rows={savedRows} /> : null}

      {over ? null : strip}

      {board ? <WeekBoard week={week.week} status={status} board={board} legs={legOf} me={me} table={tableBefore} usual={usual} open={pending} hasTicket={!week.missed} />
        : <p className="muted">{`Fantasy scores for Week ${week.week} haven\u2019t loaded.`}</p>}

      {week.missed ? null : <TicketTape title={`Week ${week.week} ticket`}
        slots={pending ? roster.map((who) => ({ who, state: legOf[who] ? 'in' : 'waiting' })) : graded.map((g) => ({ who: ident.canonical(g.leg.who), state: legOf[ident.canonical(g.leg.who)].state }))}
        facts={[['Stake', payers.length ? `${fmtMoney(stake)} from ${nameList(payers)}` : fmtMoney(stake)],
          ...(!pending && week.toPay ? [[s && s.state === 'busted' ? 'Would have paid' : 'Pays if it hits', fmtMoney(week.toPay)]] : []),
          ...(missedBy.length ? [['Missed', nameList(missedBy, 11)]] : []),
          ...(pending && waiting.length ? [['Waiting on', nameList(waiting)]] : [])]} />}

      {missed}

      {pending || week.missed ? null : (
        <div className="weekgrid">
          <section className="card" id="legs">
            <div className="card__head"><h2>Legs</h2><span className="sub">{gr && gr.error ? 'Live scores unavailable' : 'Live during games'}</span></div>
            <ol className="legs">{rows}</ol>
            <div className="card__body inline">
              <TicketImageButton filename={`holm-week-${week.week}-ticket.png`} opts={{
                eyebrow: 'Our Holm League', title: `Week ${week.week} parlay`,
                status: s ? (s.state === 'busted' ? 'BUSTED' : s.state === 'cashed' ? 'CASHED' : `${s.won} of ${s.total} hit`) : '',
                statusTone: s ? (s.state === 'busted' ? 'loss' : s.state === 'cashed' ? 'win' : s.live ? 'live' : 'pending') : 'pending',
                legs: graded.map((g) => ({ who: whoLabel(g.leg.who), label: g.leg.label, odds: g.leg.odds, tone: TONE[g.state] || 'pending' })),
                footer: `${week.odds ? fmtOdds(week.odds) + " parlay · " : ""}holm-parlay.vercel.app/week`,
              }} />
            </div>
            {week.book ? <div className="notice"><span>{`Book: ${week.book}`}</span></div> : null}
          </section>
          <TicketFacts store={store} week={week} savedRows={savedRows} need={participants} pending={pending} s={s} statusEl={statusEl} gradeNote={gradeNote} />
        </div>)}

      {pending ? (
        <p className="muted small">{`${store.weekPayerNote(week)} · Season parlays ${seasonRecord(state.weeks, state.graded)} (cashed – busted)`}</p>
      ) : null}
    </>
  );
  const notices = (
    <>
      <ScoreNotice notice={scoreNotice(state.graded, { week: week.week, scope: 'week' })} onRetry={() => store.refreshScores(true)} />
      {kick ? <p className="rules rules--warn">{kick}</p> : null}
    </>
  );
  const stale = state.weeksError ? <p className="rules rules--warn">{'Couldn\u2019t refresh the weeks just now, so this is the last copy loaded. ' + state.weeksError}</p> : null;

  // The regular season is over: the playoff card leads, and any past week is one tap away.
  if (over) {
    return (
      <Page title="Playoffs" sub="" home>
        {stale}
        <ScoreNotice notice={scoreNotice(state.graded, { weeks: state.weeks.map((w) => w.week) })} onRetry={() => store.refreshScores(true)} />
        <PlayoffsHome looking={looking} onLook={() => {
          setLooking(!looking);
          if (!looking) setTimeout(() => { const el = document.getElementById('look-back'); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
        }} />
        <div id="look-back" className="lookback" hidden={!looking}>{looking ? <>{strip}{detail}</> : null}</div>
      </Page>
    );
  }
  const all = boards.map((b) => b.board).filter((b) => b && b.scored);
  const table = all.length === LAST_PARLAY_WEEK ? finalTable() : seasonTable(all);
  const through = table.length ? table[0].weeks : 0;
  const bets = Object.fromEntries(computeStandings(state.weeks.filter((w) => w.week <= through), state.graded, state.config, (w) => store.weekPayers(w)).map((r) => [r.who, r]));
  return (
    <Page title={`Week ${week.week}`} sub="" home>
      {week.missed ? null : notices}
      {stale}
      {detail}
      {table.length ? <SeasonTable title={`Standings through Week ${through}`} rows={table} bets={bets} me={me} /> : null}
      <WeekRules />
    </Page>
  );
}
