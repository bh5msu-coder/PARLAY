import test from 'node:test';
import assert from 'node:assert/strict';
import { FANTASY_SEASON } from '../lib/fantasy-season.mjs';
import { PLAYOFF_RACE, raceOn } from '../lib/playoff-race.mjs';
import { WEEKLY_SCORES } from '../lib/weekly-scores.mjs';
import { finalTable, gamesFrom, recordedGames, seasonTable, weekBoard } from '../lib/week-board.mjs';
import { weekStory } from '../lib/week-story.mjs';

const boards = Object.values(WEEKLY_SCORES.weeks).map(weekBoard);

test('the recorded weeks rebuild every season record and point total, using the median', () => {
  assert.equal(boards.length, FANTASY_SEASON.throughWeek);
  assert.deepEqual(seasonTable(boards).map(({ who, win, loss, points }) => ({ who, win, loss, points })), FANTASY_SEASON.rows);
  for (const t of finalTable()) assert.equal(t.matchups + t.medians, t.win, t.who);
});

test('every week: 12 managers, six beat the median, six win their matchup', () => {
  for (const b of boards) {
    assert.equal(new Set(b.rows.map((r) => r.who)).size, 12);
    assert.equal(b.rows.filter((r) => r.above).length, 6);
    assert.equal(b.rows.filter((r) => r.beat).length, 6);
  }
});

test('recorded scores are used only for a finished week of the same season', () => {
  const live = { active: 14, snapshot: { anyStarted: true } };
  assert.ok(recordedGames(13, live, 2026));
  assert.equal(recordedGames(14, live, 2026), null);
  assert.equal(recordedGames(13, live, 2027), null);
});

test('a week with a missing score has no median and hands out no wins', () => {
  const b = weekBoard(gamesFrom([{ id: 1, who: 'A' }, { id: 2, who: 'B' }], [{ homeId: 1, awayId: 2, homePoints: 90, awayPoints: null }, { homeId: 1, awayId: null }]));
  assert.equal(b.rows.length, 2);
  assert.equal(b.scored, false);
  assert.equal(b.median, null);
  assert.ok(b.rows.every((r) => !r.beat && !r.above));
});

test('the playoff card needs the three-week format and Week 15', () => {
  assert.equal(raceOn({ active: 14 }), false);
  assert.equal(raceOn({ active: 15 }), true);
  assert.equal(raceOn({ active: 18 }), true);
  assert.equal(raceOn({ active: 16 }, { ...PLAYOFF_RACE, format: 'espn-bracket' }), false);
  assert.equal(raceOn(null), false);
});

const busted = { phase: 'busted', won: 7, total: 11, mine: { label: 'Bills -3', state: 'lost' } };
test('story: a finished week reads as a two-result record, then the ticket', () => {
  const s = weekStory({ week: 14, status: 'final', board: boards[13], me: 'Brad Holm', ticket: busted });
  assert.equal(s.first, 'Brad Holm went 0–2.');
  assert.equal(s.second, 'The ticket busted at 7 of 11.');
  assert.equal(s.answers[0].rest, 'by 13.28.');
  assert.equal(s.answers[1].word, 'Below');
  assert.match(s.answers[1].rest, /The average is 110\.95\.$/);
  assert.equal(s.answers[2].word, 'Missed.');
});

test('story: live, open, sitting out and nobody picked', () => {
  const at = (x) => weekStory({ week: 14, status: 'live', board: boards[13], me: 'Kevin Sack', ticket: { phase: 'live', won: 0, total: 11 }, ...x });
  assert.equal(at().first, 'Kevin Sack is up 52.74.');
  assert.equal(at().second, 'The ticket is still alive.');
  assert.equal(at({ ticket: { ...busted, left: 3 } }).second, 'The ticket is already busted.');
  const open = at({ status: 'upcoming', table: seasonTable(boards.slice(0, 13)), usual: 104.5, ticket: { phase: 'open', inCount: 9, need: 11, stakeLine: 'X pays.' } });
  assert.equal(open.first, 'Kevin Sack plays Kyle McFadden.');
  assert.equal(open.answers[2].big, 'No pick yet');
  assert.equal(at({ me: 'Kyle Heller', ticket: { ...busted, mine: null, sitsOut: true } }).answers[2].big, 'Sits out');
  assert.deepEqual(at({ me: '' }).answers, []);
  assert.equal(at({ me: '', board: null }).first, 'Week 14.');
});
