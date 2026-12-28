import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bestTypeHead, closestTicket, favDogHead, missMargin, nearMisses, standingLine, titleHead } from '../lib/headlines.mjs';
import { gradingPending } from '../lib/load-status.mjs';

const T = (week, win, loss, result = 'busted') => ({ week, result, record: { win, loss }, hypotheticalToPay: week === 8 ? 7968 : null });

test('closest ticket: one clear winner is named, a tie or an open ticket is not', () => {
  assert.deepEqual(closestTicket([T(7, 4, 7), T(8, 8, 3), T(9, 11, 0, 'open')]), { week: 8, hit: 8, of: 11, slip: 7968 });
  assert.equal(closestTicket([T(7, 8, 3), T(8, 8, 3)]), null);
  assert.equal(closestTicket([T(8, 8, 3)]), null);
  assert.equal(closestTicket([]), null);
});

test('best bet type needs five decided picks and a clear lead', () => {
  const r = (type, rate, n = 14) => ({ type, rate, n });
  assert.equal(bestTypeHead([r('ml', 0.64), r('total', 0.58)]), 'Moneylines hit best');
  assert.equal(bestTypeHead([r('ml', 1, 2), r('total', 0.58), r('spread', 0.4)]), 'Game totals hit best');
  assert.equal(bestTypeHead([r('ml', 0.5), r('total', 0.5)]), 'Hit rate by bet type');
  assert.equal(bestTypeHead([]), 'Hit rate by bet type');
});

test('your line in the standings says tied when tied, and nothing without picks', () => {
  assert.equal(standingLine('BARD', { hit: 5, miss: 6 }, 'T-8', true), 'BARD tied for 8th at 45%.');
  assert.equal(standingLine('BARD', { hit: 5, miss: 6 }, '7', false), 'BARD is 7th at 45%.');
  assert.equal(standingLine('BARD', { hit: 0, miss: 0 }, '1', true), '');
  assert.equal(standingLine('BARD', null, undefined, true), '');
});

test('favorites and underdogs: no winner is called on a small sample or a tie', () => {
  assert.equal(favDogHead([6, 4], [4, 6]), 'Favorites beat underdogs, 60% to 40%');
  assert.equal(favDogHead([4, 6], [6, 4]), 'Underdogs beat favorites, 60% to 40%');
  assert.equal(favDogHead([5, 5], [5, 5]), 'Favorites and underdogs both hit 50%');
  assert.equal(favDogHead([2, 0], [5, 5]), 'Favorites and underdogs');
  assert.equal(favDogHead([13, 11], [0, 2]), 'Favorites hit 54%');
});

test('near misses: every recorded margin is read, closest first', () => {
  assert.deepEqual(missMargin('3.5 pts (won by 3 in OT)'), { n: 3.5, text: '3.5 points', why: 'Won by 3 in OT' });
  assert.equal(missMargin('1.5 pass yds').text, '1.5 yards');
  const rows = nearMisses(JSON.parse(readFileSync(new URL('../parlay-history.json', import.meta.url), 'utf8')));
  assert.ok(rows.length > 5);
  assert.ok(rows.every((r) => Number.isFinite(r.n)), 'no margin is left unread');
  assert.equal(rows[0].n, 0.5);
});

test('title headline counts a run of titles', () => {
  assert.equal(titleHead([{ year: 2023, owner: 'A' }, { year: 2024, owner: 'B' }, { year: 2025, owner: 'B' }]), 'B won the last two titles');
  assert.equal(titleHead([{ year: 2024, owner: 'A' }, { year: 2025, owner: 'B' }]), 'B won it in 2025');
  assert.equal(titleHead([]), 'League history');
});

test('season pages wait for every week to be graded, then stop waiting once the scores were tried', () => {
  const weeks = [{ week: 1, legs: [{}] }, { week: 2, legs: [{}] }, { week: 3, legs: [] }];
  assert.equal(gradingPending({ weeks, graded: {} }), true);
  assert.equal(gradingPending({ weeks, graded: { 1: {} } }), true, 'a partial load is still loading');
  assert.equal(gradingPending({ weeks, graded: { 1: {}, 2: { error: true } } }), false);
  assert.equal(gradingPending({ weeks, graded: {}, scoresTried: true }), false, 'a failed load shows the page');
});
