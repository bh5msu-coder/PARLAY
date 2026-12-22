import test from 'node:test';
import assert from 'node:assert/strict';
import { isParlayWeek, parlayFocusWeek, parlaySeasonOver, SEASON_OVER_TEXT, trackedWeeks } from '../lib/parlay-season.mjs';
import { nextUnusedWeek, openPickWeek } from '../lib/pick-form.mjs';
import { targetWeek } from '../lib/push-run.mjs';
import { hostBriefing, hostIntro, hostReply } from '../lib/host.mjs';
import handler from '../pages/api/pick.js';

const weeks = [13, 14, 15].map((week) => ({ week, legs: [] }));

test('Week 14 still counts; Week 15 on does not', () => {
  assert.deepEqual(trackedWeeks(weeks).map((w) => w.week), [13, 14]);
  assert.equal(isParlayWeek(14), true);
  assert.equal(isParlayWeek(15), false);
  assert.equal(parlaySeasonOver({ active: 14 }), false);
  assert.equal(parlaySeasonOver({ active: 15 }), true);
  assert.equal(parlayFocusWeek({ active: 16 }), 14);
});

test('no week takes picks once the regular season is over', () => {
  assert.equal(openPickWeek(weeks, { active: 14 }), 14);
  assert.equal(openPickWeek(weeks, { active: 16 }), null);
  assert.equal(openPickWeek([{ week: 14, locked: {} }], null), null);
  assert.equal(nextUnusedWeek(trackedWeeks(weeks), { active: 16 }), null);
});

test('the missing-picks reminder has no week to chase in the playoffs', () => {
  assert.deepEqual(targetWeek(trackedWeeks(weeks), { job: 'missing', nfl: { active: 16 } }), { number: null, record: null });
});

test('Sarge asks for no pick or stake in the playoffs', () => {
  const b = hostBriefing({ you: 'Brad Holm', clock: { active: 16, payerWeek: 15 }, legs: [] });
  assert.ok(hostIntro(b).includes(SEASON_OVER_TEXT));
  for (const q of ['do I owe the stake', 'when is my pick due', 'Bills -3.5']) assert.deepEqual(hostReply(q, b).lines, [SEASON_OVER_TEXT]);
});

test('the pick API refuses a playoff week before touching the database', async (t) => {
  const real = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('no network'); };
  t.after(() => { globalThis.fetch = real; });
  const out = {};
  const res = { setHeader() {}, status(c) { out.code = c; return this; }, send(x) { out.body = JSON.parse(x); }, end() {} };
  await handler({ method: 'POST', query: {}, headers: {}, body: { week: 16, who: 'Brad Holm', leg: {} } }, res);
  assert.equal(out.code, 409);
  assert.equal(out.body.error, SEASON_OVER_TEXT);
});
