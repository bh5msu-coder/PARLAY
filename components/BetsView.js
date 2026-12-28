'use client';
import { useEffect, useState } from 'react';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { LoadFailed } from './ui';
import { Lead, Section } from './Look';
import SeasonMoney from './SeasonMoney';
import ShortTable from './ShortTable';
import { PageSkeleton, ScoreNotice } from './Skeletons';
import { fmtMoney } from '../lib/format.mjs';
import { ident, whoLabel } from '../lib/ident.mjs';
import { closestTicket, nearMisses } from '../lib/headlines.mjs';
import { cachedHistory, loadHistory } from '../lib/history.mjs';
import { gradingPending, scoreNotice } from '../lib/load-status.mjs';
import { ticketTotals, weeklyTickets } from '../lib/stats.mjs';

// parlay-history.json is static and read-only: lib/history.mjs loads it with one GET and deep-freezes it.
// This page never writes anything: no Supabase call, no POST, no change to data/bets.json.

/** The closest recorded misses. The file that notes margins covers the early weeks only, and the page says so. */
function NearMisses({ data, me }) {
  const rows = nearMisses(data);
  if (!rows.length) return null;
  const weeks = rows.map((r) => r.week);
  const lead = rows[0];
  const alone = rows.length === 1 || rows[1].n > lead.n;
  return (
    <Section title={alone ? `${whoLabel(lead.who)} missed by ${lead.n === 0.5 ? 'half a point' : lead.text}` : 'Closest misses'} note={`Closest misses in Weeks ${Math.min(...weeks)} to ${Math.max(...weeks)}. Margins were not written down after that.`}>
      <div className="hstand"><ShortTable label="Near misses" noun="misses" head={<><th className="hide-m">Week</th><th>Manager</th><th>Pick</th><th className="hide-m">Final</th><th className="r">Missed by</th></>}
        rows={rows.map((r, i) => (
          <tr key={i} className={ident.canonical(r.who) === me ? 'me' : ''}>
            <td className="hide-m">{r.week}</td><td><b>{whoLabel(r.who)}</b></td><td>{r.label}</td><td className="hide-m muted">{r.actual || r.why || '–'}</td><td className="r">{r.text}</td>
          </tr>))} /></div>
    </Section>
  );
}

export default function BetsView() {
  const store = useLeague();
  const { state } = store;
  const [data, setData] = useState(cachedHistory());
  const [loaded, setLoaded] = useState(!!cachedHistory());
  useEffect(() => {
    let live = true;
    loadHistory().then((d) => { if (live) { setData(d); setLoaded(true); } });
    return () => { live = false; };
  }, []);
  if (!state.ready || gradingPending(state)) return <Page title="Money" skeleton="bets" wait />;
  const placed = state.weeks.filter((w) => !w.missed && (w.legs || []).length);
  const tickets = weeklyTickets(placed, state.graded);
  const t = ticketTotals(tickets);
  const close = closestTicket(tickets);
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  const bought = tickets.filter((x) => store.weekPayers(placed.find((w) => w.week === x.week)).some((p) => ident.canonical(p) === me)).length;
  const cashed = t.cashed ? `${t.cashed} of ${t.tickets} tickets cashed.` : t.busted === t.tickets ? `${t.tickets} tickets, none cashed.` : `${t.busted + t.cashed} of ${t.tickets} tickets settled, none cashed.`;
  const near = close ? ` Week ${close.week} got closest at ${close.hit} of ${close.of}${close.slip ? `, and that slip said ${fmtMoney(close.slip)}` : ''}.` : '';
  return (
    <Page title="Money" sub="Weekly $10 group parlay" skeleton="bets">
      <ScoreNotice notice={scoreNotice(state.graded, { weeks: placed.map((w) => w.week) })} onRetry={() => store.refreshScores(true)} />
      {t.tickets ? <Lead title={`${fmtMoney(t.stakeListed)} in, ${fmtMoney(t.payouts)} back`} line={cashed + near} you={bought ? `${whoLabel(me)} bought ${bought} of the ${t.tickets} tickets.` : ''} />
        : <Lead title="No tickets yet" line="Stakes and payouts show here once the first ticket is placed." />}
      <SeasonMoney store={store} />
      {!loaded ? <PageSkeleton kind="bets" label="Loading the near misses" /> : data ? <NearMisses data={data} me={me} /> : <LoadFailed what="The near misses" />}
    </Page>
  );
}
