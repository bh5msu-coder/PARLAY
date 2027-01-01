import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gradeLeg, gradeWeek } from '../lib/grade.mjs';
import { loadNflClock, resolveNflWeek } from '../lib/nfl-clock.mjs';
import { computeStandings, leagueLegTally, parlayExtras } from '../lib/standings.mjs';
import { calcParlayStats } from '../lib/history-stats.mjs';
import { nextUnusedWeek, openPickWeek, placedTicketPicks } from '../lib/pick-form.mjs';
import { normalizeFile } from '../lib/weeks.mjs';

const file = JSON.parse(fs.readFileSync(new URL('../data/bets.json', import.meta.url), 'utf8'));
const weeks = normalizeFile(file).weeks;
const history = JSON.parse(fs.readFileSync(new URL('../parlay-history.json', import.meta.url), 'utf8'));

const game = (away, awayScore, home, homeScore, state) => ({
  state, completed: state === 'post', detail: 'Q4', date: '2026-10-25T17:00Z', id: '1',
  away: { abbr: away, score: awayScore }, home: { abbr: home, score: homeScore },
});

test('gradeLeg settles moneyline, spread and total legs from a final score', () => {
  const g = game('NE', 17, 'CHI', 24, 'post');
  assert.equal(gradeLeg({ type: 'ml', team: 'CHI' }, { game: g }).state, 'won');
  assert.equal(gradeLeg({ type: 'spread', team: 'CHI', line: -7 }, { game: g }).state, 'push');
  assert.equal(gradeLeg({ type: 'total', side: 'over', line: 40.5 }, { game: g }).state, 'won');
  assert.equal(gradeLeg({ type: 'total', side: 'under', line: 40.5 }, { game: game('NE', 21, 'CHI', 24, 'in') }).state, 'lost');
});

test('gradeLeg never invents a result for unknown, TBD or first-half legs', () => {
  assert.equal(gradeLeg({ type: 'tbd' }, { game: null }).state, 'unknown');
  assert.equal(gradeLeg({ type: 'ml', team: 'CHI', result: 'unknown' }, { game: game('NE', 0, 'CHI', 30, 'post') }).state, 'unknown');
  assert.equal(gradeLeg({ type: 'spread', team: 'ATL', line: 0.5, period: '1H' }, { game: game('CHI', 0, 'ATL', 30, 'post') }).state, 'unknown');
  assert.equal(gradeLeg({ type: 'ml', team: 'CHI' }, { game: null }).state, 'pending');
});

test('gradeWeek uses recorded results without calling ESPN', async () => {
  const espn = { scoreboard: async () => { throw new Error('should not fetch'); }, summary: async () => { throw new Error('should not fetch'); } };
  const w5 = weeks.find((w) => w.week === 5);
  const r = await gradeWeek(w5, { espn });
  assert.equal(r.fromLock, true);
  assert.equal(r.summary.state, 'busted');
});

test('NFL clock rolls forward only when the current slate is final', () => {
  assert.equal(resolveNflWeek(8, { count: 14, allFinal: true }, { allFinal: true }), 9);
  assert.equal(resolveNflWeek(8, { count: 14, allFinal: false }, { allFinal: false }), 7);
  assert.equal(resolveNflWeek(18, null, { allFinal: true }), 18);
});

test('standings hit rate counts decided legs only', async () => {
  const graded = {};
  const espn = { scoreboard: async () => ({ events: [] }), summary: async () => null };
  for (const w of weeks) graded[w.week] = await gradeWeek(w, { espn });
  const rows = computeStandings(weeks, graded, file.config);
  const hit = rows.reduce((a, r) => a + r.hit, 0);
  const miss = rows.reduce((a, r) => a + r.miss, 0);
  // Weeks 2 and 4 to 7 are graded; Heller abstains from standings, so his two legs are left out.
  assert.equal(hit + miss, 55, 'weeks 2 and 4 to 7 are graded');
  assert.equal(hit, 23);
  assert.ok(rows.every((r) => r.open >= 0));
  // The league total counts every graded leg, Heller's included, so Standings and Money agree.
  const tally = leagueLegTally(weeks, graded);
  assert.deepEqual(tally, { hit: 24, miss: 33, legs: 57 });
  const settled = history.parlays.filter((p) => p.week <= 7).flatMap((p) => p.legs).filter((l) => l.result === 'win' || l.result === 'loss');
  assert.equal(tally.legs, settled.length);
  assert.equal(tally.hit, settled.filter((l) => l.result === 'win').length);
  const extras = parlayExtras(weeks, graded);
  assert.deepEqual(extras.killList.map(([who]) => who).sort(), ['Adam Meltser', 'Brad Holm', 'Chas Rossman', 'DJ Dangerous', 'Joe Mckeon', 'John Sachs', 'Kevin Sack', 'Kyle McFadden', 'Nick Curtis', 'Ryan Hoffman']);
});

test('Bets stats keep unknown legs out of the hit rate', () => {
  const S = calcParlayStats(history, (n) => n);
  const decidedWins = S.decided.filter((l) => l.result === 'win').length;
  assert.ok(S.decided.every((l) => l.result === 'win' || l.result === 'loss'));
  const open = S.legs.filter((l) => l.result === 'unknown' || l.result === 'pending').length;
  assert.equal(S.legs.length, S.decided.length + open);
  assert.equal(S.rows.reduce((a, r) => a + r.w, 0), decidedWins);
});

test('pick week and new-week helpers follow the NFL clock', () => {
  assert.equal(openPickWeek(weeks, { active: 9 }), 9);
  assert.equal(openPickWeek(weeks, null), 8);
  assert.equal(nextUnusedWeek(weeks, { active: 8 }), 9);
  assert.equal(nextUnusedWeek(weeks, { active: 10 }), 10);
});

test('a placed ticket counts as the week\'s picks on the Pick page', () => {
  const w8 = weeks.find((w) => w.week === 8);
  const picks = placedTicketPicks(w8);
  assert.equal(picks.length, 11);
  assert.ok(picks.every((p) => p.source === 'ticket' && p.leg.label));
  assert.deepEqual(placedTicketPicks({ ticket: { state: 'proposed' }, legs: w8.legs }), []);
  assert.equal(placedTicketPicks({ ticket: { state: 'placed' }, legs: [{ who: 'Brad Holm', type: 'tbd', label: 'TBD' }] }).length, 0);
});

test('week link preview reads recorded results only', async () => {
  const { weekCardFacts } = await import('../lib/share-card.mjs');
  const w8 = weeks.find((w) => w.week === 8);
  const f = weekCardFacts(w8);
  assert.equal(f.status, 'IN PLAY');
  assert.equal(f.line, '11 legs');
  assert.equal(f.odds, '+79,578');
  assert.equal(f.pays, '$7,968');
  const w7 = weeks.find((w) => w.week === 7);
  assert.equal(weekCardFacts(w7).status, 'BUSTED');
  assert.equal(weekCardFacts({ week: 9, legs: [] }).status, 'PICKS OPEN');
});

test('the link preview is the playoff race from Week 15, and the parlay before it', async () => {
  const { raceCardFacts } = await import('../lib/share-card.mjs');
  assert.equal(raceCardFacts(Date.parse('2026-12-14T23:00:00Z')), null);
  const f = raceCardFacts(Date.parse('2027-01-01T04:00:00Z'));
  assert.equal(f.title, 'Playoff race');
  assert.equal(f.line, 'Most total points over Weeks 15 to 17 wins the title.');
  assert.doesNotMatch(Object.values(f).join(' '), /parlay/i);
});

test('week share line', async () => {
  const { weekShareText } = await import('../lib/share-card.mjs');
  assert.equal(weekShareText({ week: 8, status: '0 of 11 hit · killed by DJ Cricket', odds: 79578, url: 'https://x/week' }),
    'Week 8: 0 of 11 hit · killed by DJ Cricket · +79,578\nhttps://x/week');
  assert.equal(weekShareText({ week: 9, status: 'Picks open', odds: '', url: 'u' }), 'Week 9: Picks open\nu');
});

test('clock: the NFL playoffs hold the season on Week 18, and preseason waits on Week 1', async () => {
  const board = (type, number) => ({ season: { type }, week: { number }, events: [{ date: '2027-01-10T18:00Z', status: { type: { state: 'post', completed: true } } }] });
  const espn = (type, number) => ({ scoreboard: async (w) => (w === 'now' ? board(type, number) : board(2, w)) });
  assert.equal((await loadNflClock(espn(3, 1))).active, 18);
  assert.equal((await loadNflClock(espn(4, 1))).active, 18);
  assert.equal((await loadNflClock(espn(2, 17))).active, 18);
  const pre = { scoreboard: async (w) => (w === 'now' ? { season: { type: 1 }, week: { number: 3 } } : { events: [{ date: '2027-09-10T00:20Z', status: { type: { state: 'pre' } } }] }) };
  assert.equal((await loadNflClock(pre)).active, 1);
});
