import { rankLabels } from './standings.mjs';

const list = (names) => (names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names.join(''));
const pct = (r) => Math.round((r.hit / (r.hit + r.miss)) * 100) + '%';

/** Standings headline and the sentence under it. `rows` in standings order, `totals` from ticketTotals,
 *  `tally` from leagueLegTally. Says only what is graded or recorded. */
export function standingsSummary({ rows, totals, tally, over, label = (n) => n, money = (n) => '$' + n }) {
  if (!tally.legs && !totals.unknown) return { head: 'No graded picks yet', line: 'Managers are ranked once the first legs are graded.' };
  const settled = totals.cashed + totals.busted;
  // Weeks still loading, or a finished season with a ticket not graded yet: a leader named now could be wrong.
  if (totals.unknown || (over && settled < totals.tickets)) {
    return { head: 'Still grading', line: `${settled} of ${totals.tickets} tickets graded so far. The order below can change.` };
  }
  const ranks = rankLabels(rows);
  const top = rows.filter((r, i) => ranks[i] === ranks[0]);
  const rate = pct(top[0]);
  const many = top.length > 1;
  const who = top.length > 3 ? `${top.length} managers` : list(top.map((r) => label(r.who)));
  const head = many ? `${who} ${over ? 'tied for first' : 'are tied'} at ${rate}` : `${who} ${over ? 'finished first' : 'leads'} at ${rate}`;
  const legs = `The league ${over ? '' : 'has '}hit ${tally.hit} of ${tally.legs} legs (${pct({ hit: tally.hit, miss: tally.legs - tally.hit })}).`;
  let tickets;
  if (!settled) tickets = 'No ticket is settled yet.';
  else if (totals.cashed) tickets = `${totals.cashed} of ${settled} settled tickets cashed. Recorded winnings are ${money(totals.payouts)}.`;
  else if (settled === 1) tickets = `The one settled ticket busted, so winnings are ${money(0)}.`;
  else tickets = `${settled === 2 ? 'Both' : `All ${settled}`} ${settled < totals.tickets ? 'settled ' : ''}tickets busted, so winnings are ${money(0)}.`;
  return { head, line: `${legs} ${tickets}` };
}

/** The rotating nickname without the part the main name already says: "Jarnson" + "Jarn the Action" gives
 *  "the Action". Empty when the two are the same name. */
export function nickBeside(main, nick, realName = '') {
  const low = (s) => String(s || '').toLowerCase();
  if (!nick || low(main) === low(nick)) return '';
  const [first, ...rest] = nick.split(' ');
  const surname = realName.split(' ').slice(1).join(' ');
  const said = low(main).split(' ').some((w) => w.startsWith(low(first))) || low(first) === low(surname);
  return said ? rest.join(' ') : nick;
}

/** One line per ticket, newest first. A cashed ticket with no payout on file says so instead of $0. */
export function ticketRows(tickets) {
  return tickets.slice().sort((a, b) => b.week - a.week).map((t) => {
    const r = t.record;
    const total = r ? r.win + r.loss + (r.open || 0) : 0;
    const paid = t.payoutRecorded != null ? t.payoutRecorded : t.result === 'busted' ? 0 : t.result === 'cashed' ? 'Not entered' : 'Open';
    return { week: t.week, legs: total ? `${r.win} of ${total}` : '–', slip: t.hypotheticalToPay, paid };
  });
}
