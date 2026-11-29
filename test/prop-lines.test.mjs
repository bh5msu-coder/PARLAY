import assert from 'node:assert/strict';
import test from 'node:test';
import handler from '../pages/api/espn.js';
import { matchProp, playersInText, propLineToForm, rosterIndex, slimPropBets, statFromText } from '../lib/prop-lines.mjs';
import { formToLeg } from '../lib/pick-form.mjs';
import { formPropKey, legPropKey } from '../lib/props.mjs';
import { hostReply } from '../lib/host.mjs';
import { parseType, guessStat } from '../lib/ticket.mjs';
import { ident } from '../lib/ident.mjs';

const ref = (id) => ({ $ref: `http://sports.core.api.espn.com/v2/sports/football/leagues/nfl/seasons/2026/athletes/${id}?lang=en` });
const item = (type, id, value, name) => ({ type: { id: String(type), name: name || '' }, athlete: ref(id), current: value == null ? {} : { target: { value } }, open: {} });
const rosterData = (abbr, players) => ({ team: { abbreviation: abbr }, athletes: [{ items: players.map(([id, displayName, pos]) => ({ id, displayName, position: { abbreviation: pos } })) }] });

const cin = rosterData('CIN', [['1', 'Joe Burrow', 'QB'], ['2', "Ja'Marr Chase", 'WR']]);
const no = rosterData('NO', [['3', 'Tyler Shough', 'QB'], ['4', 'Chris Olave', 'WR']]);
const index = new Map([...rosterIndex(no, 'NO'), ...rosterIndex(cin, 'CIN')]);
const items = [
  item(8, '1', 280.5), item(8, '1', 280.5), item(15, '1', 0.5), item(13, '2', 85.5), item(31, '2', null),
  item(26, '1', 0.5, 'Total Tackles'), item(15, '3', 0.5), item(13, '99', 40.5), item(13, '4', null),
];

test('prop lines: only box-score stats, named from the rosters, one per player and stat', () => {
  const props = slimPropBets(items, index);
  assert.deepEqual(props.map((p) => [p.player, p.stat, p.line]), [
    ['Joe Burrow', 'passYds', 280.5],
    ["Ja'Marr Chase", 'recYds', 85.5],
    ['Joe Burrow', 'passINT', 0.5],
    ['Tyler Shough', 'passINT', 0.5],
    ["Ja'Marr Chase", 'anyTD', null],
  ]);
  assert.equal(props[0].team, 'CIN');
});

test('prop lines: typed stat words map to the grader keys', () => {
  assert.equal(statFromText('Burrow over 0.5 INT'), 'passINT');
  assert.equal(statFromText('Burrow over 1.5 pass TDs'), 'passTD');
  assert.equal(statFromText('Burrow over 250 passing yards'), 'passYds');
  assert.equal(statFromText('Chase under 80 rec yds'), 'recYds');
  assert.equal(statFromText('Chase 6.5 receptions'), 'receptions');
  assert.equal(statFromText('Chase first TD'), 'firstTD');
  assert.equal(statFromText('Chase anytime TD'), 'anyTD');
  assert.equal(statFromText('Bills -3.5'), '');
  assert.equal(statFromText('Saints ML'), '');
  assert.deepEqual(playersInText('chase over 80 rec yds', ['Joe Burrow', "Ja'Marr Chase"]), ["Ja'Marr Chase"]);
});

test('prop lines: "Saints ML" is a moneyline, not an interceptions prop', () => {
  assert.equal(parseType('Saints ML'), 'ml');
  assert.equal(guessStat('Saints ML'), 'anyTD');
  assert.equal(parseType('Burrow over 0.5 INT'), 'total');
  assert.equal(guessStat('Burrow 0.5 interceptions'), 'passINT');
});

const games = [
  { id: '401', away: 'NO', home: 'CIN', awayId: '18', homeId: '4', pre: true, kick: 'Sun 1:00 PM', lines: {
    book: 'DraftKings',
    spread: { away: { line: 9.5, odds: -106 }, home: { line: -9.5, odds: -113 } },
    total: { over: { line: 48.5, odds: -106 }, under: { line: 48.5, odds: -113 } },
    ml: { away: { line: null, odds: 409 }, home: { line: null, odds: -540 } },
  } },
  { id: '402', away: 'CHI', home: 'DET', pre: false, kick: 'Thu 1:00 PM', lines: null },
];
const books = [{ game: games[0], props: slimPropBets(items, index) }];
const roster = ident.parlayRoster();
const b = { you: roster[0], active: 12 };

test('prop lines: a typed prop with no number takes the DraftKings line; a typed number is kept and noted', () => {
  const m = matchProp('Burrow over INT', books);
  assert.deepEqual([m.ok, m.prop.player, m.side, m.line], [true, 'Joe Burrow', 'over', 0.5]);
  const kept = matchProp('Chase under 80 rec yds', books);
  assert.deepEqual([kept.line, kept.bookLine, kept.moved, kept.side], [80, 85.5, true, 'under']);
  assert.equal(matchProp('Shough over 50 rec yds', books).reason, 'no-line');
  assert.equal(matchProp('Mahomes over 250 passing yards', books).reason, 'no-player');
});

test('Sarge: a typed prop reads back week, game, bet and price, and saves as a gradeable leg', () => {
  const r = hostReply('Burrow over 0.5 INT', b, { roster, games, books });
  assert.equal(r.ok, true);
  assert.deepEqual([r.leg.type, r.leg.player, r.leg.stat, r.leg.side, r.leg.line, r.leg.game], ['player', 'Joe Burrow', 'passINT', 'over', 0.5, ['NO', 'CIN']]);
  const text = r.lines.join(' ');
  assert.match(text, /Week 12 · NO at CIN \(Sun 1:00 PM\)/);
  assert.match(text, /Joe Burrow over 0\.5 interceptions thrown/);
  assert.match(text, /Price: not listed/);
});

test('Sarge: game lines fill from the current DraftKings line when the number is left off', () => {
  const spread = hostReply('Bengals spread', b, { roster, games });
  assert.deepEqual([spread.ok, spread.leg.team, spread.leg.line, spread.leg.odds], [true, 'CIN', -9.5, -113]);
  const total = hostReply('NO at CIN under', b, { roster, games });
  assert.deepEqual([total.ok, total.leg.side, total.leg.line, total.leg.odds], [true, 'under', 48.5, -113]);
  const ml = hostReply('Saints ML', b, { roster, games });
  assert.deepEqual([ml.ok, ml.leg.type, ml.leg.team, ml.leg.odds], [true, 'ml', 'NO', 409]);
  const own = hostReply('Bengals -10', b, { roster, games });
  assert.deepEqual([own.leg.line, own.leg.odds], [-10, '']);
  assert.match(own.lines.join(' '), /DraftKings has CIN at -9\.5 right now; I kept your -10/);
});

test('Sarge: refuses games that have kicked off and props the box score cannot settle', () => {
  const started = hostReply('Lions -2.5', b, { roster, games });
  assert.equal(started.ok, undefined);
  assert.match(started.lines[0], /CHI at DET has already kicked off/);
  const tackles = hostReply('Burrow over 1.5 tackles', b, { roster, games, books });
  assert.match(tackles.lines[0], /can only settle props/);
});

test('prop lines: a yardage prop gets a board key with its side, the same from the form and the saved leg', () => {
  const form = propLineToForm(games[0], { player: "Ja'Marr Chase", stat: 'recYds', line: 85.5 }, 'under', '');
  assert.equal(form.label, "Ja'Marr Chase Under 85.5 receiving yards");
  const leg = Object.assign(formToLeg(form), { game: ['NO', 'CIN'] });
  assert.equal(formPropKey(form), legPropKey(leg));
  assert.match(formPropKey(form), /recYds-under-/);
});

test('/api/espn?path=props: needs numeric ids and returns named DraftKings lines', async () => {
  const res = () => ({ headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(o) { this.body = o; return this; }, send(t) { this.body = t; return this; }, end() { return this; } });
  const bad = res();
  await handler({ method: 'GET', query: { path: 'props', event: 'x', away: '18', home: '4' } }, bad);
  assert.equal(bad.statusCode, 400);
  const prev = global.fetch;
  const urls = [];
  global.fetch = async (url) => {
    urls.push(url);
    const body = url.includes('/propBets') ? { pageCount: 1, items } : url.includes('/teams/4/') ? cin : no;
    return { ok: true, status: 200, json: async () => body };
  };
  try {
    const ok = res();
    await handler({ method: 'GET', query: { path: 'props', event: '401873087', away: '18', home: '4' } }, ok);
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.body.book, 'DraftKings');
    assert.equal(ok.body.props.length, 5);
    assert.ok(urls.every((u) => u.startsWith('https://sports.core.api.espn.com/') || u.startsWith('https://site.api.espn.com/')));
  } finally { global.fetch = prev; }
});
