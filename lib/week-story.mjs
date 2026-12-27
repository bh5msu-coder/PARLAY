/** The words at the top of a week: two headlines (your fantasy week, then the ticket) and three short answers.
 *  Pure, so the tests can read every phase. `ticket.phase` is open, in, live, busted, cashed, unrecorded or none. */
export const fmtPts = (n) => (n == null ? '–' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
export const ordinal = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');

const LEG_WORD = { won: 'Hit', lost: 'Missed', live: 'Live', push: 'Push', void: 'Void', unknown: 'Not recorded' };
export const legWord = (state) => LEG_WORD[state] || 'To play';

export function ticketLine(t) {
  if (t.phase === 'open') return `${t.inCount} of ${t.need} picks are in.`;
  if (t.phase === 'busted' && t.left) return 'The ticket is already busted.';
  if (t.phase === 'busted') return `The ticket busted at ${t.won} of ${t.total}.`;
  if (t.phase === 'cashed') return `The ticket cashed, ${t.won} of ${t.total}.`;
  if (t.phase === 'live') return t.won ? `${t.won} of ${t.total} legs have hit.` : 'The ticket is still alive.';
  if (t.phase === 'in') return 'The ticket is in.';
  if (t.phase === 'unrecorded') return 'The ticket has no result on file.';
  return t.noFile ? 'No ticket on file.' : 'No ticket was placed.';
}

/** `status` is the fantasy week: upcoming, live or final. `table` is the season before this week. */
export function weekStory({ week, status, board, me, ticket, table = [], usual = null, label = (n) => n }) {
  const mine = board && me ? board.rows.find((r) => r.who === me) : null;
  const counted = !!(mine && board.scored && status !== 'upcoming');
  const live = status === 'live';
  const second = ticketLine(ticket);
  const legRest = ticket.phase === 'none' ? 'No ticket for this week.' : ticket.phase === 'open' ? ticket.stakeLine
    : ticket.phase === 'in' || ticket.phase === 'unrecorded' ? `${ticket.total} legs on the ticket.` : `${ticket.won} of ${ticket.total} legs hit${ticket.phase === 'live' || ticket.left ? ' so far' : ''}.`;
  const leg = {
    label: 'On the ticket',
    big: ticket.mine ? ticket.mine.label : ticket.phase === 'none' ? 'No ticket' : ticket.sitsOut ? 'Sits out' : ticket.phase === 'open' ? 'No pick yet' : 'No leg',
    word: ticket.mine && ticket.mine.state ? legWord(ticket.mine.state) + '.' : '', good: !!(ticket.mine && ticket.mine.state === 'won'), rest: legRest,
  };

  if (!mine) {
    const top = board && board.scored && status !== 'upcoming' ? board.rows.find((r) => r.rank === 1) : null;
    const first = top ? `${label(top.who)} ${live ? 'has' : 'had'} the high score.` : `Week ${week}.`;
    return { first, second, answers: me ? [leg] : [] };
  }
  const you = label(me);
  const opp = label(mine.opp);
  if (!counted) {
    const rec = (who) => table.find((t) => t.who === who);
    const a = rec(me);
    const b = rec(mine.opp);
    return {
      first: `${you} plays ${opp}.`, second,
      answers: [
        { label: `Against ${opp}`, big: a && b ? `${a.win}–${a.loss}` : 'No games yet', mid: a && b ? 'vs' : '', big2: a && b ? `${b.win}–${b.loss}` : '', word: '',
          rest: a && b ? `Season records. ${you} averages ${fmtPts(a.points / a.weeks)}, ${opp} ${fmtPts(b.points / b.weeks)}.` : 'Both start at 0–0.' },
        { label: 'To beat the median', big: usual == null ? 'Top six' : fmtPts(usual), mid: usual == null ? '' : 'usually does it', word: '',
          rest: a ? `${you} beat the week’s median ${a.medians} of ${a.weeks} times.` : 'Finish above the middle score for a second win.' },
        leg,
      ],
    };
  }
  const gap = Math.abs(mine.points - mine.oppPoints);
  const off = Math.abs(mine.points - board.median);
  const even = mine.points === mine.oppPoints;
  const wins = (mine.beat ? 1 : 0) + (mine.above ? 1 : 0);
  return {
    first: !live ? `${you} went ${wins}–${2 - wins}.` : even ? `${you} is tied.` : `${you} is ${mine.beat ? 'up' : 'down'} ${fmtPts(gap)}.`,
    second,
    answers: [
      { label: `Against ${opp}`, big: fmtPts(mine.points), mid: 'to', big2: fmtPts(mine.oppPoints), word: even ? 'Tied' : live ? (mine.beat ? 'Ahead' : 'Behind') : mine.beat ? 'Won' : 'Lost', good: mine.beat, rest: even ? 'so far.' : `by ${fmtPts(gap)}.` },
      { label: 'Against the median', big: fmtPts(mine.points), mid: 'to', big2: fmtPts(board.median), line: true, word: mine.above ? 'Above' : 'Below', good: mine.above, rest: `by ${fmtPts(off)}, ${ordinal(mine.rank)} of ${board.rows.length}. The average is ${fmtPts(board.average)}.` },
      leg,
    ],
  };
}
