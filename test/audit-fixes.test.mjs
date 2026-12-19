import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeLeg, propLine } from '../lib/grade.mjs';

const game = { state: 'post', completed: true, detail: 'Final', home: { abbr: 'NYJ', score: 22 }, away: { abbr: 'DEN', score: 24 }, date: '2026-12-13T18:00Z', id: '1' };
const box = (ints) => ({ boxscore: { players: [{ statistics: [{ name: 'passing', labels: ['C/ATT', 'YDS', 'TD', 'INT'], athletes: [{ athlete: { displayName: 'Bo Nix' }, stats: ['24/37', '314', '1', String(ints)] }] }] }] }, scoringPlays: [] });
const nix = { type: 'player', label: 'Bo Nix 1+ Int', game: ['DEN', 'NYJ'], side: 'over', line: 1, player: 'BO NIX', stat: 'passINT' };

test('"1+" prop with a stored whole-number line: exactly one wins (Week 14 Bo Nix)', () => {
  assert.equal(gradeLeg(nix, { game, summary: box(1) }).state, 'won');
  assert.equal(gradeLeg(nix, { game, summary: box(0) }).state, 'lost');
});

test('propLine leaves half-point lines, unders and plain whole numbers alone', () => {
  assert.equal(propLine({ label: 'Gibbs 30+ rec yds', line: 29.5 }), 29.5);
  assert.equal(propLine({ label: 'Gibbs 30+ rec yds', line: 30 }), 29.5);
  assert.equal(propLine({ label: 'Allen over 40 rush yds', line: 40 }), 40);
  assert.equal(propLine({ label: 'Nix 1+ Int', line: 1, side: 'under' }), 1);
  assert.equal(propLine({ label: 'Mahomes 2.1+ odd', line: 1 }), 1);
});

import { computeAchievements } from '../lib/achievements.mjs';
test('worst cold run names its weeks and the current run, so a past streak does not read as current', () => {
  const L = (week, status) => ({ who: 'Brad Holm', week, status, type: 'ml' });
  const legs = [L(4, 'lost'), L(5, 'lost'), L(6, 'lost'), L(7, 'lost'), L(8, 'won'), L(12, 'lost'), L(14, 'won')];
  const cold = computeAchievements(legs, 'league database').find((b) => b.id === 'cold-streak');
  assert.equal(cold.name, 'Worst cold run');
  assert.equal(cold.detail, '4 straight losing picks');
  assert.deepEqual(cold.runs, [{ who: 'Brad Holm', from: 4, to: 7, now: 'W1' }]);
});
