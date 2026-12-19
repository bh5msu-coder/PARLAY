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
