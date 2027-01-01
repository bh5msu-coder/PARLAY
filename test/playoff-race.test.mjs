import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PLAYOFF_RACE, raceHeadline, raceTable, raceTrophy, raceWeekStatus, raceWeeksStarted } from '../lib/playoff-race.mjs';
import { slimFfl } from '../pages/api/espn.js';

const T = ['Nick Curtis', 'John Sachs', 'Kevin Sack', 'Adam Meltser'];
const wk = (...p) => T.map((who, i) => ({ who, points: p[i] }));
const W15 = wk(124.28, 119, 84.6, 119.06);
const pre16 = { active: 16, snapshot: { anyStarted: false } };
const live16 = { active: 16, snapshot: { anyStarted: true } };

test('before Week 16 the race stands on the Week 15 finals', () => {
  const t = raceTable({ 15: W15 }, pre16);
  assert.deepEqual(t.rows.map((r) => [r.place, r.who, r.total, r.back]), [
    [1, 'Nick Curtis', 124.28, 0], [2, 'Adam Meltser', 119.06, 5.22], [3, 'John Sachs', 119, 5.28], [4, 'Kevin Sack', 84.6, 39.68]]);
  assert.deepEqual(t.rows[0].points, [124.28, null, null]);
  assert.deepEqual(raceWeeksStarted(pre16), [15]);
  assert.equal(raceHeadline(t).head, 'Nick Curtis leads by 5.22');
  assert.match(raceHeadline(t).line, /1 of 3 weeks played, 2 to go/);
});

test('Week 15 stays on the board when ESPN fails, but a live week is never invented', () => {
  assert.equal(raceTable(null, pre16).rows[0].total, 124.28);
  const t = raceTable({ 15: W15 }, live16);
  assert.deepEqual(t.missing, [16]);
  assert.equal(t.done, false);
  assert.match(raceHeadline(t).line, /Week 16 scores didn’t load/);
});

test('live and final weeks add up and re-rank', () => {
  const t = raceTable({ 15: W15, 16: wk(10, 0, 60.5, 20) }, live16);
  assert.deepEqual(t.rows.map((r) => [r.who, r.total]), [['Kevin Sack', 145.1], ['Adam Meltser', 139.06], ['Nick Curtis', 134.28], ['John Sachs', 119]]);
  assert.match(raceHeadline(t).line, /Week 16 is being played now/);
  const end = raceTable({ 15: W15, 16: wk(100, 100, 100, 100), 17: wk(90, 110, 100, 80) }, { active: 18 });
  assert.equal(end.done, true);
  assert.equal(raceHeadline(end).head, 'John Sachs wins the title');
  assert.equal(raceHeadline(end).line, 'Won by 14.72 points over 3 weeks.');
  assert.equal(raceWeekStatus(17, { active: 18 }), 'final');
});

test('a tie at the top is called a tie', () => {
  const t = raceTable({ 15: W15, 16: wk(0, 5.28, 0, 0) }, live16);
  assert.deepEqual(t.rows.map((r) => r.place), [1, 1, 3, 4]);
  assert.match(raceHeadline(t).head, /^Nick Curtis and John Sachs are tied$/);
});

test('ffl: a two-week ESPN round gives each week its own points, never the running total', () => {
  const data = (home) => ({
    members: [], teams: [{ id: 1 }, { id: 2 }],
    settings: { scheduleSettings: { matchupPeriods: { 14: [14], 15: [15, 16], 16: [17, 18] } } },
    schedule: [{ matchupPeriodId: 15, home: { teamId: 1, ...home }, away: { teamId: 2 } }],
  });
  const pts = (home, week) => slimFfl(data(home), week).standings.find((t) => t.id === 1).points;
  const mid = { pointsByScoringPeriod: { 15: 100 }, totalPointsLive: 142.5, totalPoints: 100 };
  assert.equal(pts(mid, 15), 100);
  assert.equal(pts(mid, 16), 42.5);
  assert.equal(pts({ pointsByScoringPeriod: { 15: 100, 16: 50 }, totalPoints: 150 }, 16), 50);
  assert.equal(pts({ pointsByScoringPeriod: { 15: 100 }, totalPointsLive: 100 }, 16), null);
  assert.equal(slimFfl(data(mid), 16).matchups.length, 1);
  assert.equal(slimFfl(data(mid), 17).matchups.length, 0);
});

test('ffl: a one-week final after a two-week semifinal lands on Week 17, not Week 16', () => {
  // The league's real 2026 setup: ESPN round 15 is Weeks 15 and 16, and round 16 is Week 17.
  const game = (matchupPeriodId, a, b) => ({ matchupPeriodId, home: { teamId: 1, ...a }, away: { teamId: 2, ...b } });
  const data = {
    members: [], teams: [{ id: 1 }, { id: 2 }],
    settings: { scheduleSettings: { matchupPeriods: { 14: [14], 15: [16, 15], 16: [17] } } },
    schedule: [
      game(15, { totalPoints: 212.06, pointsByScoringPeriod: { 15: 124.28, 16: 87.78 } }, { totalPoints: 219.56, pointsByScoringPeriod: { 15: 119, 16: 100.56 } }),
      game(16, { totalPoints: 0, totalPointsLive: 32.6, pointsByScoringPeriod: { 17: 32.6 } }, { totalPoints: 0, totalPointsLive: 40.5, pointsByScoringPeriod: { 17: 40.5 } }),
    ],
  };
  const games = (week) => slimFfl(data, week).matchups.map((m) => [m.homePoints, m.awayPoints]);
  assert.deepEqual(games(15), [[124.28, 119]]);
  assert.deepEqual(games(16), [[87.78, 100.56]]);
  assert.deepEqual(games(17), [[32.6, 40.5]]);
  assert.equal(slimFfl(data, 17).standings.find((t) => t.id === 2).points, 40.5);
});

test('the trophy shows only for one outright winner once every week is final', () => {
  const all = (w17) => ({ 15: W15, 16: wk(100, 100, 100, 100), 17: w17 });
  const final = { active: 17, snapshot: { anyStarted: true, allFinal: true } };
  const art = raceTrophy(raceTable(all(wk(90, 110, 100, 80)), final));
  for (const f of [art.still, art.turn]) assert.ok(existsSync(new URL('../public' + f, import.meta.url)), f + ' exists');
  // Mid-week 17, a score that didn't load, a tie, and a season without its own art.
  assert.equal(raceTrophy(raceTable(all(wk(90, 110, 100, 80)), { active: 17, snapshot: { anyStarted: true } })), null);
  assert.equal(raceTrophy(raceTable({ 15: W15, 16: wk(100, 100, 100, 100) }, final)), null);
  assert.equal(raceTrophy(raceTable(all(wk(10, 15.28, 0, 0)), final)), null);
  assert.equal(raceTrophy(raceTable(all(wk(90, 110, 100, 80)), final), { ...PLAYOFF_RACE, trophy: undefined }), null);
});
