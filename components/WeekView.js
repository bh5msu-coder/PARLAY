'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { weekShareText } from '../lib/share-card.mjs';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { ScoreNotice } from './Skeletons';
import { scoreNotice } from '../lib/load-status.mjs';
import { StatusBadge } from './ui';
import { fmtMoney, fmtOdds } from '../lib/format.mjs';
import { ident, sitHandle, whoLabel } from '../lib/ident.mjs';
import { summarizeParlay } from '../lib/weeks.mjs';
import { seasonRecord } from '../lib/standings.mjs';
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
import { sweatOn } from '../lib/sweat.mjs';
import QuickPick from './QuickPick';
import PlayoffsHome from './PlayoffsHome';
import { parlaySeasonOver } from '../lib/parlay-season.mjs';

const TONE = { won: 'win', lost: 'loss', live: 'live', push: 'push' };

/** Names for a sentence: "A, B and C", or the first four and "+N more". */
function nameList(names) {
  const shown = names.slice(0, 4).map((x) => whoLabel(x));
  const more = names.length - shown.length;
  if (more > 0) return shown.join(', ') + ` +${more} more`;
  return shown.length > 1 ? shown.slice(0, -1).join(', ') + ' and ' + shown[shown.length - 1] : shown.join('');
}

function myName(state) {
  let who = (state.pick.form && state.pick.form.who) || '';
  if (!who) { try { who = localStorage.getItem('hp_who') || ''; } catch (e) { who = ''; } }
  return who ? ident.canonical(who) : '';
}

/** The top of This Week: one unboxed verdict that answers what week it is, how the ticket stands and what happens next.
 *  The tape under the headline is the ticket itself, one slot per leg (or per manager while picks are open). */
function Verdict({ store, week, pending, s, payers, need, hold, graded, recap }) {
  const { state } = store;
  const clock = state.nfl && state.nfl.active === week.week ? state.nfl : null;
  const pickOpen = pending && state.pick.week === week.week;
  const rows = pickOpen ? state.pick.rows || [] : [];
  const pickedSet = new Set(rows.map((r) => ident.canonical(r.who)));
  const missing = pickOpen
    ? ((state.pick.ticket && state.pick.ticket.missing) || (state.config.roster || []).filter((n) => !pickedSet.has(ident.canonical(n)))).map((n) => ident.canonical(n))
    : [];
  const me = myName(state);
  const mine = me ? rows.find((r) => ident.canonical(r.who) === me) : null;
  const stake = week.stake || 10;
  const payLine = payers.length > 1
    ? `${payers.map((x) => whoLabel(x)).join(' and ')} split the ${fmtMoney(stake)}`
    : payers.length ? `${whoLabel(payers[0])} pays the ${fmtMoney(stake)}` : `${fmtMoney(stake)} stake · payer not set yet`;
  const legCount = (week.legs || []).length;

  let phase; let pill; let head; let lines; let tape = null;
  if (s && (s.state === 'busted' || s.state === 'cashed')) {
    phase = s.state;
    pill = s.state === 'cashed' ? 'Cashed' : 'Busted';
    head = s.state === 'cashed' ? `It cashed. ${s.won} of ${s.total}.` : `Busted. ${s.won} of ${s.total} hit.`;
    const lostBy = (graded || []).filter((g) => g.state === 'lost').map((g) => whoLabel(g.leg.who));
    const joined = lostBy.length > 1 ? lostBy.slice(0, -1).join(', ') + ' and ' + lostBy[lostBy.length - 1] : lostBy.join('');
    lines = [s.state === 'cashed' ? 'Every leg came through.' : `Missed: ${joined || s.killers.map((k) => whoLabel(k)).join(', ')}.`,
      clock ? `${payLine}. Next week opens when the last game is final.` : `${payLine}.`];
  } else if (!pending && hold && !(s && s.live) && !(clock && clock.snapshot && !clock.snapshot.allFinal)) {
    phase = 'settled';
    pill = 'Not recorded';
    head = 'Result not recorded.';
    lines = ['No result was entered for this ticket.', `${payLine} · ${legCount} legs.`];
  } else if (!pending) {
    phase = s && s.live ? 'live' : 'locked';
    pill = s && s.live ? 'Live' : 'Locked';
    head = s && !hold ? (s.won + s.lost ? `${s.won} of ${s.total} hit.` : 'Ticket is in.') : 'Ticket is in.';
    lines = [s && !hold ? [s.live ? `${s.live} live` : '', s.pending ? `${s.pending} to play` : ''].filter(Boolean).join(' · ') || 'Every leg is graded.' : hold ? 'Games still to play. Results not graded yet.' : 'Loading scores.',
      `${payLine} · ${legCount} legs.`];
  } else {
    phase = 'open';
    pill = 'Picks open';
    const inCount = Math.max(0, need - missing.length);
    if (me && mine) head = 'You\u2019re in.';
    else if (me) head = 'You\u2019re not in yet.';
    else head = `${inCount} of ${need} picks in.`;
    lines = [clock && clock.firstKickLabel ? `Locks at first kick, ${clock.firstKickLabel}.` : 'Locks at kickoff.',
      [payLine, missing.length ? `Still need ${nameList(missing)}` : ''].filter(Boolean).join(' · ') + '.'];
    if (mine) lines.unshift(`Your pick: ${(mine.leg && mine.leg.label) || 'saved'}.`);
  }

  if (phase === 'open' && pickOpen) {
    const roster = (state.config.roster || []).map((n) => ident.canonical(n));
    if (roster.length) tape = roster.map((n) => ({ who: n, k: pickedSet.has(n) ? 'in' : 'waiting' }));
  } else if (graded && graded.length && !sweatOn(graded)) {
    const d = legDotsSummary(graded);
    tape = graded.map((g, i) => ({ who: g.leg.who, k: d.dots[i] }));
  }
  const tapeText = phase === 'open'
    ? [`${tape ? tape.filter((t) => t.k === 'in').length : 0} in`, missing.length ? `${missing.length} waiting` : ''].filter(Boolean).join(' · ')
    : tape ? (() => { const d = legDotsSummary(graded); return [`${d.won} hit`, d.lost ? `${d.lost} lost` : '', d.live ? `${d.live} live` : '', d.open ? `${d.open} to play` : ''].filter(Boolean).join(' · '); })() : '';
  const KN = { won: 'hit', lost: 'lost', live: 'live', push: 'push', open: 'to play', in: 'pick in', waiting: 'waiting' };

  const share = () => {
    const url = window.location.origin + '/week';
    const text = recap && recap.settled
      ? recap.text + '\n\nHolm chat: ' + (state.config.chat || DEFAULT_CHAT_URL)
      : weekShareText({ week: week.week, status: phase === 'open' ? `${pill} · ${lines[lines.length - 1]}` : `${head} ${lines[0]}`, odds: phase === 'open' ? '' : week.odds, url });
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  const copy = async () => { try { await navigator.clipboard.writeText(recap.text); toast('Recap copied'); } catch (e) { toast('Copy failed'); } };

  return (
    <section className={'verdict verdict--' + phase} aria-label="This week">
      <div className="verdict__meta">
        {phase === 'busted' || phase === 'cashed' ? null : <span className={'verdict__pill verdict__pill--' + phase}>{pill}</span>}
        <span>{[clock ? 'This week' : null, `Week ${week.week}`, week.book || null, week.odds && phase !== 'open' ? fmtOdds(week.odds) : null].filter(Boolean).join(' · ')}</span>
      </div>
      <h2 className="verdict__head">{head}</h2>
      {tape ? (
        <a className="legtape" href={phase === 'open' ? '#pick' : '#legs'} aria-label={`${phase === 'open' ? 'Picks' : 'Legs'}: ${tapeText}`}>
          <span className="legtape__slots">{tape.map((t, i) => <span key={i} className={'legtape__slot legtape__slot--' + t.k} data-who={whoLabel(t.who)} title={`${whoLabel(t.who)}: ${KN[t.k] || t.k}`} />)}</span>
          <span className="legtape__text">{tapeText}</span>
        </a>
      ) : null}
      <div className="verdict__lines">{lines.filter(Boolean).map((l, i) => <p key={i} className={i === 0 ? 'verdict__lead' : 'verdict__note'}>{l}</p>)}</div>
      <div className="verdict__actions">
        {phase === 'open' ? (
          <button className="btn btn--cta" type="button" onClick={() => {
            state.pick.boardOpen = true; store.emit();
            setTimeout(() => { const el = document.getElementById('pick'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 0);
          }}>{mine ? 'Change my pick' : 'Make my pick'}</button>
        ) : null}
        <button className={'btn ' + (phase === 'open' ? 'btn--ghost' : 'btn--secondary')} type="button" onClick={share}>{recap && recap.settled ? 'Share recap' : 'Share to WhatsApp'}</button>
        {recap && recap.settled ? <button className="btn btn--ghost" type="button" onClick={copy}>Copy</button> : null}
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

/** One dot per leg: hit, lost, live, push or still to play, with the next kickoff. Sticks under the top on phones. */
export function legDotsSummary(graded, now = Date.now()) {
  const dots = graded.map((g) => (g.state === 'won' ? 'won' : g.state === 'lost' ? 'lost' : g.state === 'live' ? 'live' : g.state === 'push' || g.state === 'void' ? 'push' : 'open'));
  const count = (k) => dots.filter((d) => d === k).length;
  const next = graded
    .filter((g) => g.state !== 'won' && g.state !== 'lost' && g.state !== 'live' && g.leg.gameDate && Date.parse(g.leg.gameDate) > now)
    .map((g) => Date.parse(g.leg.gameDate)).sort((a, b) => a - b)[0];
  return { dots, won: count('won'), lost: count('lost'), live: count('live'), open: count('open'), next: next || null };
}

function WeekTabs({ store }) {
  const { state } = store;
  const ref = useRef(null);
  // The chip row scrolls sideways on a phone; bring the selected week into view instead of leaving it cut off.
  useEffect(() => {
    const el = ref.current && ref.current.querySelector('[aria-selected="true"]');
    if (el && ref.current.scrollWidth > ref.current.clientWidth) ref.current.scrollLeft = el.offsetLeft - (ref.current.clientWidth - el.offsetWidth) / 2;
  }, [state.selectedWeek]);
  return (
    <div className="tabs" role="tablist" aria-label="Weeks" ref={ref}>
      {store.weekTabNumbers().map((n) => (
        <button key={n} className="tab" role="tab" type="button" aria-selected={n === state.selectedWeek ? 'true' : 'false'} onClick={() => store.selectWeek(n)}>{'Wk ' + n}</button>
      ))}
    </div>
  );
}

export default function WeekView() {
  const store = useLeague();
  const { state } = store;
  const [looking, setLooking] = useState(false);
  if (!state.ready) return <Page title="This week’s parlay" skeleton="week" />;
  const n = state.selectedWeek || (state.nfl && state.nfl.active);
  const week = (n && store.weekRecord(n)) || (state.weeks.length ? state.weeks[state.weeks.length - 1] : null);
  if (!week) {
    return (
      <Page title="No tickets yet" sub="The commissioner adds the first week from the Commissioner tab.">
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
  const missed = week.missed ? (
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

  const detail = missed || (
    <>
      <Verdict store={store} week={week} pending={pending} s={s} payers={payers} need={participants} hold={hold} graded={pending ? null : graded} recap={recap} />

      {pending ? null : <SweatBar graded={graded} />}

      {pending && state.pick.week === week.week ? <QuickPick /> : null}

      {savedRows ? <PickChanges week={week.week} rows={savedRows} /> : null}

      {pending ? null : (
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

  // Parlays are over: the season and the parlay share the page, and any ticket is one tap away.
  if (parlaySeasonOver(state.nfl)) {
    return (
      <Page title="Playoffs" sub="">
        {stale}
        <ScoreNotice notice={scoreNotice(state.graded, { weeks: state.weeks.map((w) => w.week) })} onRetry={() => store.refreshScores(true)} />
        <PlayoffsHome looking={looking} onLook={() => {
          setLooking(!looking);
          if (!looking) setTimeout(() => { const el = document.getElementById('look-back'); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
        }} />
        <div id="look-back" className="lookback" hidden={!looking}>{looking ? <><h2 className="plain__h">Parlay weeks</h2><WeekTabs store={store} />{detail}</> : null}</div>
      </Page>
    );
  }
  return (
    <Page title={`Week ${week.week} parlay`} sub={week.missed ? 'Not placed' : pending ? 'Picks are open' : `${participants}-way split`}>
      <WeekTabs store={store} />
      {week.missed ? null : notices}
      {stale}
      {detail}
    </Page>
  );
}
