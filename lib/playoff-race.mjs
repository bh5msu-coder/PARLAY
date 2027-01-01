/** The 2026 fantasy championship race: the four playoff teams add up their points over Weeks 15, 16 and 17, and the
 *  totals rank them 1st to 4th (the teams voted for this format). ESPN runs its own bracket; this is the one that counts. */
export const PLAYOFF_RACE = {
  season: 2026,
  // The four teams vote on the format each year. The playoff card only knows this one: any other value turns it off.
  format: 'three-week-total',
  weeks: [15, 16, 17],
  // The Tuesday after the last regular-season game. From then on the shared link's preview is about the race. Update it each season.
  starts: '2026-12-15T12:00:00Z',
  // public/trophy/<name>.webp and <name>-turn.webp. A season without art of its own shows no trophy.
  trophy: '2026',
  // Regular-season finish, 1st to 4th.
  teams: ['Nick Curtis', 'John Sachs', 'Kevin Sack', 'Adam Meltser'],
  // Final scores already played. Used only when ESPN can't give the week, so a finished week never drops out.
  recorded: {
    15: { 'Nick Curtis': 124.28, 'John Sachs': 119, 'Kevin Sack': 84.6, 'Adam Meltser': 119.06 },
    16: { 'Nick Curtis': 87.78, 'John Sachs': 100.56, 'Kevin Sack': 114.98, 'Adam Meltser': 82.96 },
  },
};

const round = (n) => Math.round(n * 100) / 100;
const score = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/** 'final', 'live' or 'upcoming' for one race week, from the NFL clock. */
export function raceWeekStatus(week, nfl) {
  const active = Number(nfl && nfl.active) || 0;
  if (week < active) return 'final';
  if (week > active) return 'upcoming';
  const snap = nfl.snapshot || {};
  return snap.allFinal ? 'final' : snap.anyStarted ? 'live' : 'upcoming';
}

/** The race weeks that have started, so have points to read. */
export function raceWeeksStarted(nfl, race = PLAYOFF_RACE) {
  return race.weeks.filter((w) => raceWeekStatus(w, nfl) !== 'upcoming');
}

/** Whether the home page shows the playoff card: the format is the three-week total and its first week has come. It
 *  stays up after the last week as the final result, until the NFL clock starts a new season. */
export function raceOn(nfl, race = PLAYOFF_RACE) {
  return race.format === 'three-week-total' && Number(nfl && nfl.active) >= race.weeks[0];
}

/** Standings for the race. `byWeek` is { 15: [{ who, points }] }. A started week with no score stays blank and is
 *  listed in `missing`; it is never counted as a zero without saying so. */
export function raceTable(byWeek, nfl, race = PLAYOFF_RACE) {
  const weeks = race.weeks.map((week) => ({ week, status: raceWeekStatus(week, nfl) }));
  const missing = new Set();
  const rows = race.teams.map((who, i) => {
    const points = weeks.map(({ week, status }) => {
      if (status === 'upcoming') return null;
      const row = ((byWeek && byWeek[week]) || []).find((r) => r.who === who);
      let p = score(row && row.points);
      if (p == null && status === 'final') p = score((race.recorded[week] || {})[who]);
      if (p == null) missing.add(week);
      return p;
    });
    return { who, seed: i + 1, points, total: round(points.reduce((a, p) => a + (p || 0), 0)) };
  });
  rows.sort((a, b) => b.total - a.total || a.seed - b.seed);
  for (const r of rows) {
    r.place = 1 + rows.filter((x) => x.total > r.total).length;
    r.tied = rows.filter((x) => x.total === r.total).length > 1;
    r.back = round(rows[0].total - r.total);
  }
  return {
    weeks, rows, missing: [...missing],
    started: weeks.some((w) => w.status !== 'upcoming'),
    live: weeks.some((w) => w.status === 'live'),
    done: weeks.every((w) => w.status === 'final') && !missing.size,
    finals: weeks.filter((w) => w.status === 'final').length,
  };
}

/** The rule in one sentence. */
export function raceRule({ weeks }) {
  return `Most total points over Weeks ${weeks[0].week} to ${weeks[weeks.length - 1].week} wins the title.`;
}

/** The trophy art for the final card, or null. Only one outright winner gets it: never mid-race, on a tie, or while a
 *  score is missing. */
export function raceTrophy(table, race = PLAYOFF_RACE) {
  const first = table.rows.filter((r) => r.place === 1);
  return table.done && first.length === 1 && race.trophy ? { still: `/trophy/${race.trophy}.webp`, turn: `/trophy/${race.trophy}-turn.webp` } : null;
}

/** The headline and the line under it. `label` turns a full name into the name the site shows. */
export function raceHeadline(table, label = (n) => n) {
  const { rows, weeks, missing, started, live, done, finals } = table;
  const rule = raceRule(table);
  if (!started) return { head: 'Four teams, three weeks', line: rule };
  const top = rows.filter((r) => r.place === 1).map((r) => label(r.who));
  if (missing.length) return { head: 'The title race', line: `Some Week ${missing.join(' and ')} scores didn’t load, so these totals are not complete.` };
  if (top.length > 1) {
    const names = top.slice(0, -1).join(', ') + ' and ' + top[top.length - 1];
    return { head: done ? `${names} tied for the title` : `${names} are tied`, line: rule };
  }
  const lead = (rows[1].total === rows[0].total ? 0 : rows[1].back).toFixed(2);
  if (done) return { head: `${top[0]} wins the title`, line: `Won by ${lead} points over ${weeks.length} weeks.` };
  const left = weeks.length - finals;
  const next = weeks.find((w) => w.status !== 'final');
  const when = live ? `Week ${next.week} is being played now.` : `${finals} of ${weeks.length} weeks played, ${left} to go.`;
  return { head: `${top[0]} leads by ${lead}`, line: `${when} ${rule}` };
}
