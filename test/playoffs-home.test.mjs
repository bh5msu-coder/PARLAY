import test from 'node:test';
import assert from 'node:assert/strict';
import { FANTASY_SEASON } from '../lib/fantasy-season.mjs';
import { PLAYOFF_RACE } from '../lib/playoff-race.mjs';
import { parlaySummary } from '../lib/parlay-summary.mjs';
import { ident } from '../lib/ident.mjs';

test('the recorded season adds up: 12 teams, 28 results each, half wins, best record first', () => {
  const { rows } = FANTASY_SEASON;
  assert.equal(new Set(rows.map((r) => ident.canonical(r.who))).size, 12);
  assert.ok(rows.every((r) => ident.person(r.who) && r.win + r.loss === 28));
  assert.equal(rows.reduce((a, r) => a + r.win, 0), 168);
  assert.deepEqual(rows.slice().sort((a, b) => b.win - a.win || b.points - a.points), rows);
  assert.deepEqual(rows.slice(0, 4).map((r) => r.who), PLAYOFF_RACE.teams);
});

const A = 'Nick Curtis', B = 'John Sachs';
const week = (n, extra) => ({ week: n, stake: 10, legs: [{ who: A }, { who: B }], ...extra });
const grade = (a, b) => ({ graded: [{ leg: { who: A }, state: a }, { leg: { who: B }, state: b }],
  summary: { state: a === 'won' && b === 'won' ? 'cashed' : 'busted', won: [a, b].filter((x) => x === 'won').length, lost: [a, b].filter((x) => x === 'lost').length, pushes: 0, pending: 0, live: 0, total: 2, killers: [] } });

test('the parlay half sums the season once every ticket is graded', () => {
  const weeks = [week(1), week(2), { week: 3, missed: true, legs: [] }];
  const s = parlaySummary(weeks, { 1: grade('won', 'lost'), 2: grade('lost', 'lost') }, {}, () => []);
  assert.equal(s.ready, true);
  assert.equal(s.head, '0 of 2 parlays cashed');
  assert.match(s.line, /^Nick Curtis finished first at 1–1\./);
  assert.deepEqual(s.facts, [['Legs hit', '1 of 4 (25%)'], ['Closest ticket', 'Week 1, 1 of 2 legs'], ['Total staked', 20], ['Total won', 0]]);
});

test('a ticket still being graded holds the totals back', () => {
  const s = parlaySummary([week(1), week(2)], { 1: grade('won', 'lost') }, {}, () => []);
  assert.equal(s.ready, false);
  assert.equal(s.line, '1 of 2 tickets graded so far.');
  assert.deepEqual(s.rows, []);
});
