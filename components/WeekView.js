'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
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
import LineAlerts from './LineAlerts';
import TicketImageButton from './TicketImageButton';
import { sweatOn } from '../lib/sweat.mjs';
import QuickPick from './QuickPick';

const TONE = { won: 'win', lost: 'loss', live: 'live', push: 'push' };

/** Recap of a settled week (busted or cashed). Open or unrecorded weeks get no recap. */
function RecapCard({ week, state }) {
  const t = weeklyTickets([week], state.graded)[0];
  const legs = weeklyLegs([week], state.graded);
  const r = buildRecap(Object.assign({}, t, { legs }), 'recorded results');
  if (!r.settled) return null;
  const share = () => window.open('https://wa.me/?text=' + encodeURIComponent(r.text + '\n\nHolm chat: ' + (state.config.chat || DEFAULT_CHAT_URL)), '_blank');
  const copy = async () => { try { await navigator.clipboard.writeText(r.text); toast('Recap copied'); } catch (e) { toast('Copy failed'); } };
  return (
    <section className="card">
      <div className="card__head"><h2>{r.title}</h2><span className="sub">From recorded results</span></div>
      <div className="card__body">
        <p className="recap">{r.text}</p>
        <div className="inline">
          <button className="btn btn--secondary btn--sm" type="button" onClick={share}>Share to WhatsApp</button>
          <button className="btn btn--ghost btn--sm" type="button" onClick={copy}>Copy</button>
        </div>
      </div>
    </section>
  );
}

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

/** One card that answers: what week is it, am I in, what happens next. Open, locked and settled each get their own copy. */
function ThisWeekCard({ store, week, pending, s, payers, need, hold }) {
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

  let phase; let pill; let sub; let head; let line; let cta;
  if (s && (s.state === 'busted' || s.state === 'cashed')) {
    phase = 'settled';
    pill = s.state === 'cashed' ? 'Cashed' : 'Busted';
    sub = s.state === 'cashed' ? `${s.won} of ${s.total} hit` : `${s.won} of ${s.total} hit · killed by ${s.killers.map((k) => whoLabel(k)).join(', ')}`;
    head = s.state === 'cashed' ? 'IT CASHED.' : 'BUSTED.';
    line = clock ? `${payLine} · next week opens when the last game is final` : payLine;
    cta = { href: '#legs', text: 'See the legs' };
  } else if (!pending && hold && !(s && s.live) && !(clock && clock.snapshot && !clock.snapshot.allFinal)) {
    phase = 'settled';
    pill = 'Not recorded';
    sub = 'No result was entered for this ticket';
    head = 'RESULT NOT RECORDED.';
    line = `${payLine} · ${(week.legs || []).length} legs`;
    cta = { href: '#legs', text: 'See the legs' };
  } else if (!pending) {
    phase = 'locked';
    pill = s && s.live ? 'Live' : 'Locked';
    sub = s && !hold ? `${s.won} of ${s.total} hit · ${s.live} live · ${s.pending} to play` : hold ? 'Games still to play · results not graded yet' : 'Loading scores';
    head = s && s.lost ? 'STILL SWEATING.' : 'TICKET IS IN.';
    line = `${payLine} · ${(week.legs || []).length} legs`;
    cta = { href: '#legs', text: 'Watch the legs' };
  } else {
    phase = 'open';
    pill = 'Picks open';
    sub = clock && clock.firstKickLabel ? `Locks at first kick · ${clock.firstKickLabel}` : 'Locks at kickoff';
    const inCount = Math.max(0, need - missing.length);
    if (me && mine) head = 'YOU’RE IN.';
    else if (me) head = 'YOU’RE NOT IN YET.';
    else head = `${inCount} OF ${need} PICKS IN.`;
    line = [payLine, missing.length ? `Still need ${nameList(missing)}` : 'Every pick is in'].join(' · ');
    cta = { href: '#pick', text: mine ? 'Change my pick' : 'Make my pick' };
  }

  return (
    <section className={'card thisweek thisweek--' + phase} aria-label="This week">
      <div className="thisweek__top">
        <span className="label">{clock ? `This week’s parlay · Week ${week.week}` : `Week ${week.week} parlay`}</span>
        <span className={'thisweek__pill thisweek__pill--' + phase}>{pill}</span>
      </div>
      <span className="small muted">{sub}</span>
      <h2 className="thisweek__head">{head}</h2>
      {mine ? <span className="small">{`Your pick: ${(mine.leg && mine.leg.label) || 'saved'}`}</span> : null}
      <span className="small">{line}</span>
      <div className="inline">
        <Link className="btn btn--primary" href={cta.href}>{cta.text}</Link>
        <button className="btn btn--secondary" type="button" onClick={() => {
          const url = window.location.origin + '/week';
          window.open('https://wa.me/?text=' + encodeURIComponent(weekShareText({ week: week.week, status: phase === 'open' ? `${pill} · ${line}` : sub, odds: phase === 'open' ? '' : week.odds, url })), '_blank');
        }}>Share to WhatsApp</button>
      </div>
    </section>
  );
}

const TICKET_TEXT = {
  proposed: 'Proposed — not placed at a sportsbook',
  placed: 'Placed at a sportsbook',
  settled: 'Placed and settled',
};

/** The three separate facts about a week. None implies another. */
function StateChips({ week, savedRows, need, config, payers }) {
  const st = weekStates(week, savedRows);
  const proof = 'Proof of placement: ' + rule(config, 'placementProof').text.charAt(0).toLowerCase() + rule(config, 'placementProof').text.slice(1);
  const t = st.ticket;
  const placed = t.state !== 'proposed';
  const slip = week.slip && isSlipUrl(SUPABASE_URL, week.slip.url) ? week.slip : null;
  return (
    <section className="chips" aria-label="Week status">
      <div className="statechip">
        <span className="label">{placed ? 'On the ticket' : 'Picks saved'}</span>
        <span className="statechip__v">{`${st.picksSaved} / ${need}`}</span>
        <span className="small muted">{placed ? 'Legs on the placed slip.' : 'A saved pick is not a bet.'}</span>
      </div>
      <div className="statechip">
        <span className="label">Owes this week</span>
        <span className="paychips">{payers.length ? payers.map((p) => (
          <span key={p} className="pill pill--open">{`${whoLabel(p)} owes ${fmtMoney(payerShare(week.stake || 10, payers.length))}`}</span>)) : <span className="small muted">Payer not set yet</span>}</span>
        <span className="small muted">Settled on the side, not tracked here.</span>
      </div>
      <div className={'statechip' + (placed ? '' : ' statechip--no')}>
        <span className="label">Ticket <InfoTip k="ticketState" label="ticket state" /></span>
        <span className="statechip__v">{week.missed ? 'Not placed. Never submitted' : TICKET_TEXT[t.state] || t.state}</span>
        <span className="small muted">{t.evidence}{placed || week.missed ? '' : ' ' + proof}</span>
        {slip ? <a className="slipthumb" href={slip.url} target="_blank" rel="noreferrer"><img src={slip.url} alt={`Week ${week.week} bet slip`} loading="lazy" /><span className="small">Slip photo · tap to open</span></a> : null}
      </div>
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

function LegDots({ graded }) {
  const d = legDotsSummary(graded);
  const parts = [`${d.won} hit`, d.lost ? `${d.lost} lost` : '', d.live ? `${d.live} live` : '', d.open ? `${d.open} to play` : ''].filter(Boolean);
  const nextLabel = d.next ? 'next ' + new Date(d.next).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) + ' ET' : '';
  return (
    <a className="legdots" href="#legs" aria-label={`Legs: ${parts.join(', ')}`}>
      <span className="legdots__row">{d.dots.map((k, i) => <span key={i} className={'legdot legdot--' + k} />)}</span>
      <span className="legdots__text">{parts.join(' · ')}{nextLabel ? ` · ${nextLabel}` : ''}</span>
    </a>
  );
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
  if (!state.ready) return <Page title="This week’s parlay" skeleton="week" />;
  const n = state.selectedWeek || (state.nfl && state.nfl.active);
  const week = (n && store.weekRecord(n)) || (state.weeks.length ? state.weeks[state.weeks.length - 1] : null);
  if (!week) {
    return (
      <Page title="No tickets yet" sub="The commissioner adds the first week from the Commissioner tab.">
        <div className="card"><div className="empty">No weeks yet. Add the current NFL week from the Commissioner tab.</div></div>
      </Page>
    );
  }
  const gr = state.graded[week.week];
  const legs = week.legs || [];
  const pending = !week.missed && (!!week.pendingTicket || !legs.length);
  const participants = legs.length || (state.config.roster || []).length || 11;
  const split = rule(state.config, 'payoutSplit');
  const money = weekMoney(week);
  const ticketState = weekStates(week).ticket.state;
  const savedRows = state.pick.week === week.week ? state.pick.rows : null;
  const payer = store.weekPayer(week);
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
  if (week.missed) {
    return (
      <Page title={`Week ${week.week} parlay`} sub="Not placed">
        <WeekTabs store={store} />
        <section className="card">
          <div className="card__head"><h2>No ticket this week</h2><span className="status status--unknown">Not placed</span></div>
          <div className="card__body"><p>{`The Week ${week.week} parlay was never submitted to a sportsbook, so there is nothing to grade or pay out.`}</p></div>
        </section>
        {legs.length ? (
          <section className="card">
            <div className="card__head"><h2>Picks that week</h2><span className="sub">Never bet</span></div>
            <ol className="legs">{legs.map((l, i) => <li key={l.id || i} className="leg"><span className="label">{whoLabel(l.who)}</span><span>{l.label}</span></li>)}</ol>
          </section>) : null}
        <h2 className="sectionhead">Ticket and money</h2>
        <StateChips week={week} savedRows={null} need={participants} config={state.config} payers={payers} />
      </Page>
    );
  }

  return (
    <Page title={`Week ${week.week} parlay`} sub={pending ? 'Picks are open' : `${participants}-way split`}>
      <WeekTabs store={store} />
      <ScoreNotice notice={scoreNotice(state.graded, { week: week.week, scope: 'week' })} onRetry={() => store.refreshScores(true)} />
      {kick ? <p className="rules rules--warn">{kick}</p> : null}
      {state.weeksError ? <p className="rules rules--warn">{'Couldn\u2019t refresh the weeks just now, so this is the last copy loaded. ' + state.weeksError}</p> : null}

      {pending ? null : sweatOn(graded) ? <SweatBar graded={graded} /> : <LegDots graded={graded} />}

      <ThisWeekCard store={store} week={week} pending={pending} s={s} payers={payers} need={participants} hold={hold} />

      {pending && state.pick.week === week.week ? <QuickPick /> : null}

      {pending && savedRows && savedRows.length ? (
        <div className="inline">
          <TicketImageButton filename={`holm-week-${week.week}-picks.png`} label="Share picks image" opts={{
            eyebrow: 'Our Holm League · picks in', title: `Week ${week.week} picks`,
            status: `${savedRows.length} of ${participants} in`, statusTone: 'pending',
            legs: savedRows.map((r) => ({ who: whoLabel(r.who), label: (r.leg && r.leg.label) || '', odds: r.leg && r.leg.odds, tone: 'pending' })),
            footer: 'Picks: holm-parlay.vercel.app/pick',
          }} />
        </div>) : null}
      {pending && savedRows ? <LineAlerts rows={savedRows} games={state.pick.games || []} /> : null}
      {savedRows ? <PickChanges week={week.week} rows={savedRows} /> : null}

      {pending ? null : (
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
        </section>)}

      {pending ? null : <>
      <h2 className="sectionhead">Ticket and money</h2>
      <StateChips week={week} savedRows={savedRows} need={participants} config={state.config} payers={payers} />

      <section className="card banner">
        <div>
          <span className="label">Payer</span>
          <span className="big">{payers.length > 1 ? `${payers.map((x) => whoLabel(x)).join(' and ')} pay ${fmtMoney(payerShare(week.stake || 10, payers.length))} each` : payer ? `${whoLabel(payer)} pays ${fmtMoney(week.stake || 10)}` : `Stake ${fmtMoney(week.stake || 10)} · payer not recorded`}</span>
          <span className="small">{store.weekPayerNote(week)}</span>
        </div>
        <div>
          <span className="label">Ticket</span>
          <span className="big">{pending ? 'Not placed yet' : week.missed ? 'Not placed · never submitted' : ticketState === 'proposed' ? `${legs.length} legs · not placed` : `${legs.length} legs · placed by ${week.placedBy ? whoLabel(week.placedBy) : '—'}`}</span>
          <span className="small">{(state.config.abstain || []).length ? `${state.config.abstain.map((x) => sitHandle(x)).join(', ')} sits` : ''}</span>
        </div>
        <div>
          <span className="label">Parlay status</span>
          <div>{statusEl}</div>
          <span className="small">{gradeNote || (pending ? 'After the previous week’s last game is final' : '')}</span>
        </div>
      </section>

      <section className="stats" aria-label="Week stats">
        <div className="card stat"><span className="label">Parlay odds</span><span className="stat__value">{pending ? '—' : fmtOdds(week.odds)}</span><span className="stat__delta">{`${fmtMoney(week.stake || 10)} stake`}</span></div>
        <div className="card stat"><span className="label">Hypothetical payout <InfoTip k="hypothetical" label="hypothetical payout" /></span><span className="stat__value">{pending ? '—' : fmtMoney(week.toPay)}</span><span className="stat__delta">{pending || week.toPay === '' || week.toPay == null ? '' : split.decided ? `If every leg hits · ${split.value === 'in-person' ? 'split in person' : 'split ' + split.value}` : 'If every leg hits · split not decided'}</span></div>
        <div className="card stat"><span className="label">Legs settled</span><span className="stat__value">{s ? `${s.won + s.lost + s.pushes} / ${s.total}` : '–'}</span><span className="stat__delta">{s ? `${s.live} live · ${s.pending} to play` : (pending ? 'Ticket not in yet' : '')}</span></div>
        <div className="card stat"><span className="label">Season parlays</span><span className="stat__value">{seasonRecord(state.weeks, state.graded)}</span><span className="stat__delta">cashed – busted</span></div>
      </section>
      </>}

      {pending ? (
        <p className="muted small">{`${store.weekPayerNote(week)} · Season parlays ${seasonRecord(state.weeks, state.graded)} (cashed – busted)`}</p>
      ) : (
        <>
        <RecapCard week={week} state={state} />
        </>
      )}
    </Page>
  );
}
