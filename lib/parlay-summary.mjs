import { computeStandings, leagueLegTally, rankLabels } from './standings.mjs';
import { ticketTotals, weeklyTickets } from './stats.mjs';

const list = (names) => (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names.join(''));

/** The finished parlay season for the playoffs home page: headline, manager standings and four facts. Built from the
 *  same records and grades as Standings. Until every ticket is graded, `ready` is false and nothing is totalled. */
export function parlaySummary(weeks, graded, config, payersOf, label = (n) => n) {
  const placed = (weeks || []).filter((w) => !w.missed && (w.legs || []).length);
  const tickets = weeklyTickets(placed, graded);
  const totals = ticketTotals(tickets);
  const settled = totals.cashed + totals.busted;
  if (!placed.length || settled < placed.length) {
    return { ready: false, head: 'The parlay season', line: placed.length ? `${settled} of ${placed.length} tickets graded so far.` : 'No tickets on file.', rows: [], facts: [] };
  }
  const rows = computeStandings(placed, graded, config, payersOf);
  const ranks = rankLabels(rows);
  const top = rows.filter((r, i) => ranks[i] === ranks[0]);
  const { legs, hit } = leagueLegTally(placed, graded);
  const fewest = Math.min(...tickets.map((t) => t.record.loss));
  const close = tickets.filter((t) => t.record.loss === fewest);
  const best = close[0].record;
  return {
    ready: true,
    head: `${totals.cashed} of ${placed.length} parlays cashed`,
    line: `${list(top.map((r) => label(r.who)))} finished first at ${top[0].hit}–${top[0].miss}. Parlays are done until next season.`,
    rows: rows.map((r, i) => ({ who: r.who, rank: ranks[i], hit: r.hit, miss: r.miss, rate: r.hit + r.miss ? r.hit / (r.hit + r.miss) : null })),
    facts: [
      ['Legs hit', `${hit} of ${legs}${legs ? ` (${Math.round((hit / legs) * 100)}%)` : ''}`],
      ['Closest ticket', close.length > 1 ? `Weeks ${list(close.map((t) => t.week))}, ${fewest} missed` : `Week ${close[0].week}, ${best.win} of ${best.win + best.loss} legs`],
      ['Total staked', totals.stakeListed],
      ['Total won', totals.payouts],
    ],
  };
}
