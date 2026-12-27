/** The fantasy side of a week. Each week counts two results: beat your opponent, and finish above the week's median
 *  (the top six scores of twelve). The average is shown as text only; it decides nothing. */
import { FANTASY_SEASON } from './fantasy-season.mjs';
import { LAST_PARLAY_WEEK } from './parlay-season.mjs';
import { raceWeekStatus } from './playoff-race.mjs';
import { WEEKLY_SCORES } from './weekly-scores.mjs';

const round = (n) => Math.round(n * 100) / 100;
const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/** Matchups as [home, points, away, points] from an ESPN week whose rows already carry `who`. A bye is left out. */
export function gamesFrom(rows, matchups) {
  const name = (id) => ((rows || []).find((r) => r.id === id) || {}).who || '';
  return (matchups || []).filter((m) => name(m.homeId) && name(m.awayId))
    .map((m) => [name(m.homeId), num(m.homePoints), name(m.awayId), num(m.awayPoints)]);
}

/** A finished week's recorded games, or null when the week is still open, or belongs to another season. */
export function recordedGames(week, nfl, season, book = WEEKLY_SCORES) {
  if (season !== book.season || raceWeekStatus(week, nfl) !== 'final') return null;
  return book.weeks[week] || null;
}

/** One week scored: a row per manager plus the week's median and average. Those stay null until every score is in. */
export function weekBoard(games) {
  if (!games || !games.length) return null;
  const rows = games.flatMap(([a, ap, b, bp], pair) => [
    { who: a, points: num(ap), opp: b, oppPoints: num(bp), pair },
    { who: b, points: num(bp), opp: a, oppPoints: num(ap), pair },
  ]);
  const scored = rows.every((r) => r.points != null);
  const order = rows.map((r) => r.points).sort((x, y) => x - y);
  const mid = order.length / 2;
  const median = scored ? round((order[Math.ceil(mid) - 1] + order[Math.floor(mid)]) / 2) : null;
  const average = scored ? round(order.reduce((a, p) => a + p, 0) / order.length) : null;
  for (const r of rows) {
    r.beat = scored && r.points > r.oppPoints;
    r.above = scored && r.points > median;
    r.rank = scored ? 1 + rows.filter((x) => x.points > r.points).length : null;
  }
  return { rows, median, average, scored };
}

/** The fantasy table over a list of finished weeks' boards, best record first, then points. */
export function seasonTable(boards) {
  const by = new Map();
  for (const b of boards) {
    if (!b || !b.scored) continue;
    for (const r of b.rows) {
      const t = by.get(r.who) || { who: r.who, weeks: 0, matchups: 0, medians: 0, points: 0 };
      t.weeks += 1; t.matchups += r.beat ? 1 : 0; t.medians += r.above ? 1 : 0; t.points = round(t.points + r.points);
      by.set(r.who, t);
    }
  }
  return [...by.values()].map((t) => ({ ...t, win: t.matchups + t.medians, loss: t.weeks * 2 - t.matchups - t.medians }))
    .sort((a, b) => b.win - a.win || b.points - a.points);
}

/** The finished regular season, with each record split into matchups won and medians beaten. */
export function finalTable(season = FANTASY_SEASON, book = WEEKLY_SCORES) {
  const split = seasonTable(Object.values(book.weeks).map(weekBoard));
  return season.rows.map((r) => ({ ...split.find((t) => t.who === r.who), ...r }));
}

/** The regular-season weeks whose fantasy scores are final. */
export function finishedWeeks(nfl) {
  return Array.from({ length: LAST_PARLAY_WEEK }, (_, i) => i + 1).filter((w) => raceWeekStatus(w, nfl) === 'final');
}
