import test from 'node:test';
import assert from 'node:assert/strict';
import { nickBeside, standingsSummary, ticketRows } from '../lib/standings-summary.mjs';
import { awardRows } from '../lib/achievements.mjs';

const row = (who, hit, miss, busts = 0) => ({ who, hit, miss, busts });
const totals = (o) => ({ tickets: 3, cashed: 0, busted: 3, payouts: 0, ...o });
const tally = { hit: 3, legs: 6 };

test('the headline names the leader, and reads as finished once the parlay season is over', () => {
  const rows = [row('A', 2, 1), row('B', 1, 2)];
  assert.deepEqual(standingsSummary({ rows, totals: totals(), tally }), { head: 'A leads at 67%', line: 'The league has hit 3 of 6 legs (50%). All 3 tickets busted, so winnings are $0.' });
  assert.equal(standingsSummary({ rows, totals: totals(), tally, over: true }).head, 'A finished first at 67%');
});

test('ties, unsettled weeks and cashed tickets are said plainly', () => {
  const tied = [row('A', 1, 1), row('B', 1, 1)];
  assert.equal(standingsSummary({ rows: tied, totals: totals(), tally }).head, 'A and B are tied at 50%');
  assert.match(standingsSummary({ rows: tied, totals: totals({ busted: 2, open: 1 }), tally }).line, /Both settled tickets busted/);
  assert.match(standingsSummary({ rows: tied, totals: totals({ busted: 2, cashed: 1, payouts: 900 }), tally }).line, /1 of 3 settled tickets cashed\. Recorded winnings are \$900\./);
  assert.equal(standingsSummary({ rows: tied, totals: totals({ busted: 0 }), tally: { hit: 0, legs: 0 } }).head, 'No graded picks yet');
});

test('no leader is named while a week is still missing its grades', () => {
  const rows = [row('A', 2, 0), row('B', 0, 2)];
  const s = standingsSummary({ rows, totals: totals({ busted: 2, unknown: 1 }), tally });
  assert.deepEqual(s, { head: 'Still grading', line: '2 of 3 tickets graded so far. The order below can change.' });
  assert.equal(standingsSummary({ rows, totals: totals({ busted: 2, open: 1 }), tally, over: true }).head, 'Still grading');
});

test('the nickname beside a name drops what the name already says', () => {
  assert.equal(nickBeside('Jarnson', 'Jarn the Action', 'John Sachs'), 'the Action');
  assert.equal(nickBeside('Giant DJ', 'DJ the Trap', 'DJ'), 'the Trap');
  assert.equal(nickBeside('Jewla', 'Meltser Truck Stick', 'Adam Meltser'), 'Truck Stick');
  assert.equal(nickBeside('Mustache Ride', 'Nick O-Town', 'Nick Curtis'), 'Nick O-Town');
  assert.equal(nickBeside('BARD', 'BARD', 'Brad Holm'), '');
});

test('tickets run newest first and a missing payout is never shown as $0 on a cashed ticket', () => {
  const t = (week, result, payoutRecorded = null) => ({ week, result, payoutRecorded, hypotheticalToPay: null, record: { win: 2, loss: 1, open: 0 } });
  assert.deepEqual(ticketRows([t(1, 'busted'), t(2, 'cashed'), t(3, 'cashed', 50), t(4, 'open')]).map((r) => [r.week, r.legs, r.paid]),
    [[4, '2 of 3', 'Open'], [3, '2 of 3', 50], [2, '2 of 3', 'Not entered'], [1, '2 of 3', 0]]);
});

test('awards are one row per winner, with ties marked and past runs dated', () => {
  const legs = [];
  for (let w = 1; w <= 6; w++) for (const [who, s] of [['Nick Curtis', w < 6 ? 'won' : 'lost'], ['John Sachs', w < 6 ? 'won' : 'lost'], ['Brad Holm', w < 5 ? 'lost' : 'won']]) legs.push({ who, week: w, status: s, type: 'ml', ticketResult: 'busted' });
  const { rows, always } = awardRows(legs, 'test');
  const runs = rows.filter((r) => r.id === 'hot-hand');
  assert.deepEqual(runs.map((r) => [r.label, r.value, r.now]), [['Best run', '5 wins, Weeks 1 to 5', 'L1'], ['Best run (tied)', '5 wins, Weeks 1 to 5', 'L1']]);
  assert.deepEqual(rows.filter((r) => r.id === 'cold-streak').map((r) => [r.value, r.now]), [['4 losses, Weeks 1 to 4', 'W2']]);
  assert.equal(rows[0].value, '5–1, 83%');
  assert.deepEqual([always.all, always.tickets], [true, 6]);
});
