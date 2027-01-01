import { slimRoster } from '../../lib/props.mjs';
import { rosterIndex, slimPropBets } from '../../lib/prop-lines.mjs';

const FFL_SEASON = '2026';

function allowBrowser(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function espnCookies() {
  const s2 = process.env.ESPN_S2 || process.env.espn_s2 || '';
  let swid = process.env.ESPN_SWID || process.env.SWID || '';
  if (swid && !swid.startsWith('{')) swid = `{${swid}}`;
  const parts = [];
  if (s2) parts.push('espn_s2=' + s2);
  if (swid) parts.push('SWID=' + swid);
  return parts.join('; ');
}

function configuredLeagueId() {
  const league = String(process.env.ESPN_LEAGUE_ID || '182263').trim();
  return /^[0-9]{1,10}$/.test(league) ? league : '';
}

function fantasySeason(value) {
  if (value == null || value === '') return FFL_SEASON;
  return value === FFL_SEASON ? FFL_SEASON : '';
}

function scoringPeriodId(week) {
  if (week == null || week === '') return '';
  if (typeof week !== 'string' || !/^(?:[1-9]|1[0-8])$/.test(week)) return null;
  return week;
}

function fantasyLeagueQueryOk(queryLeague, league) {
  if (queryLeague == null || queryLeague === '') return true;
  return typeof queryLeague === 'string' && queryLeague === league;
}

function pinnedFantasyUrl(league, week) {
  const period = scoringPeriodId(week);
  if (period == null) return '';
  const expectedPath = `/apis/v3/games/ffl/seasons/${FFL_SEASON}/segments/0/leagues/${league}`;
  const url = new URL(`https://lm-api-reads.fantasy.espn.com${expectedPath}`);
  if (url.origin !== 'https://lm-api-reads.fantasy.espn.com' || url.pathname !== expectedPath) return '';
  if (url.username || url.password || url.hash) return '';
  url.searchParams.append('view', 'mMatchupScore');
  url.searchParams.append('view', 'mTeam');
  url.searchParams.append('view', 'mSettings');
  if (period) url.searchParams.set('scoringPeriodId', period);
  if (url.pathname !== expectedPath) return '';
  return url.href;
}

function memberName(m) {
  if (!m) return '';
  return [m.firstName, m.lastName].filter(Boolean).join(' ') || m.displayName || '';
}

export function slimFfl(data, scoringPeriodId) {
  const sp = Number(scoringPeriodId);
  const members = {};
  for (const m of data.members || []) members[String(m.id)] = memberName(m);
  const teams = {};
  for (const t of data.teams || []) {
    const owners = (t.owners || []).map((id) => members[String(id)]).filter(Boolean);
    const pbs = t.pointsByScoringPeriod || {};
    const fromPeriod = pbs[sp] != null ? pbs[sp] : pbs[String(sp)];
    teams[t.id] = {
      id: t.id,
      abbrev: t.abbrev || '',
      team: `${t.location || ''} ${t.nickname || ''}`.trim(),
      owner: owners[0] || '',
      points: fromPeriod == null || fromPeriod === '' ? null : Number(fromPeriod),
    };
  }
  // Head-to-head pairings for this period (additive field; awayId is null on a bye).
  const matchups = [];
  const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
  // ESPN playoff rounds can cover two weeks (matchupPeriods { 15: [15, 16] }), and then a side's total is both weeks added up.
  // Later rounds then run behind the calendar ({ 16: [17] }), so a round's week always comes from this list, not its number.
  const periodsOf = ((data.settings || {}).scheduleSettings || {}).matchupPeriods || {};
  for (const mu of data.schedule || []) {
    const period = mu.matchupPeriodId != null ? mu.matchupPeriodId : mu.scoringPeriodId;
    const listed = (period != null && periodsOf[period]) || [];
    const covers = listed.length ? listed.map(Number) : period != null ? [Number(period)] : [sp];
    if (!covers.includes(sp)) continue;
    const weeks = covers.length > 1 ? covers : null;
    // One week's points. In a two-week round only that week's own score counts, never the running total.
    const side = (x) => {
      if (!x) return null;
      const live = num(x.totalPointsLive);
      if (!weeks) return live != null ? live : num(x.totalPoints);
      const by = x.pointsByScoringPeriod || {};
      const own = num(by[sp]);
      if (own != null) return own;
      const before = weeks.filter((w) => w < sp).map((w) => num(by[w]));
      if (live == null || !before.length || before.some((p) => p == null)) return null;
      const now = live - before.reduce((a, p) => a + p, 0);
      return now > 0.001 ? Math.round(now * 100) / 100 : null;
    };
    if (mu.home && mu.home.teamId != null) {
      matchups.push({
        homeId: mu.home.teamId,
        awayId: mu.away && mu.away.teamId != null ? mu.away.teamId : null,
        homePoints: side(mu.home),
        awayPoints: side(mu.away),
      });
    }
    for (const x of [mu.home, mu.away]) {
      if (!x || x.teamId == null) continue;
      const row = teams[x.teamId] || (teams[x.teamId] = {
        id: x.teamId, abbrev: '', team: '', owner: '', points: null,
      });
      if (row.points != null && !Number.isNaN(row.points)) continue;
      row.points = side(x);
    }
  }
  const standings = Object.values(teams).sort((a, b) => {
    if (a.points == null && b.points == null) return String(a.owner).localeCompare(String(b.owner));
    if (a.points == null) return 1;
    if (b.points == null) return -1;
    return a.points - b.points || String(a.owner).localeCompare(String(b.owner));
  });
  const last = standings.find((t) => t.points != null) || null;
  return { scoringPeriodId: sp, last, standings, matchups };
}

const PROP_PAGE_MAX = 4;

/** DraftKings player prop lines for one game (ESPN's public odds feed, provider 100), named from the two
 *  team rosters. No cookies: this is the public feed. Lines only; ESPN does not list prop prices. */
async function propLines(req, res, headers) {
  const q = req.query || {};
  const event = typeof q.event === 'string' ? q.event : '';
  const away = typeof q.away === 'string' ? q.away : '';
  const home = typeof q.home === 'string' ? q.home : '';
  if (!/^[0-9]{6,12}$/.test(event) || !/^[0-9]{1,2}$/.test(away) || !/^[0-9]{1,2}$/.test(home)) {
    res.status(400).json({ error: 'Need numeric event, away and home ids' });
    return;
  }
  const getJson = async (url) => {
    const r = await fetch(url, { headers });
    if (!r.ok) return null;
    try { return await r.json(); } catch (e) { return null; }
  };
  try {
    const base = `https://sports.core.api.espn.com/v2/sports/football/leagues/nfl/events/${event}/competitions/${event}/odds/100/propBets?limit=1000`;
    const roster = (id) => getJson(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/${id}/roster`);
    const [first, awayR, homeR] = await Promise.all([getJson(base + '&page=1'), roster(away), roster(home)]);
    const items = ((first && first.items) || []).slice();
    const pages = Math.min(Number(first && first.pageCount) || 1, PROP_PAGE_MAX);
    for (let p = 2; p <= pages; p += 1) {
      const more = await getJson(base + '&page=' + p);
      items.push(...((more && more.items) || []));
    }
    const team = (d) => (d && d.team && d.team.abbreviation) || '';
    const index = new Map([...rosterIndex(awayR, team(awayR)), ...rosterIndex(homeR, team(homeR))]);
    const props = slimPropBets(items, index);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', props.length ? 's-maxage=300, stale-while-revalidate=600' : 'no-store');
    res.status(200).json({ book: 'DraftKings', props });
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'ESPN prop lines failed', props: [] });
  }
}

export default async function handler(req, res) {
  allowBrowser(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  const path = req.query.path;
  const season = req.query.season || '2026';
  const week = req.query.week;
  const event = req.query.event;
  const headers = { 'User-Agent': 'HolmLeagueParlay/1.0', Accept: 'application/json' };

  let url;
  let cache = 's-maxage=20, stale-while-revalidate=40';
  if (path === 'scoreboard') {
    // The year goes only with a week. With no week, `dates=2026` makes ESPN answer with calendar
    // January 2026 (last season's Week 18), which put the board on Week 17 in October.
    const params = new URLSearchParams({ seasontype: '2' });
    if (week && /^[0-9]+$/.test(String(week))) {
      params.set('dates', String(season));
      params.set('week', String(week));
    }
    url = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?' + params;
  } else if (path === 'summary' && event) {
    url = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=' + encodeURIComponent(event);
  } else if (path === 'ffl') {
    const league = configuredLeagueId();
    const year = fantasySeason(req.query.season);
    url = league && year && fantasyLeagueQueryOk(req.query.league, league)
      ? pinnedFantasyUrl(league, week)
      : '';
    if (!url) {
      res.status(400).json({ error: 'Invalid fantasy league or season' });
      return;
    }
    cache = 's-maxage=30, stale-while-revalidate=60';
    const cookie = espnCookies();
    if (cookie) headers.Cookie = cookie;
  } else if (path === 'roster') {
    // One NFL team's players, slimmed to the skill positions the prop buttons list. ESPN team ids are 1-34.
    const team = typeof req.query.team === 'string' ? req.query.team : '';
    if (!/^[0-9]{1,2}$/.test(team)) {
      res.status(400).json({ error: 'Need a numeric team id' });
      return;
    }
    url = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/' + team + '/roster';
    cache = 's-maxage=3600, stale-while-revalidate=86400';
  } else if (path === 'props') {
    await propLines(req, res, headers);
    return;
  } else {
    res.status(400).json({ error: 'Need path=scoreboard|summary|ffl|roster|props' });
    return;
  }

  try {
    const r = await fetch(url, { headers, redirect: path === 'ffl' ? 'manual' : 'follow' });
    if (path === 'ffl' && r.status >= 300 && r.status < 400) {
      res.status(502).json({ error: 'ESPN fantasy request failed' });
      return;
    }
    const text = await r.text();
    res.setHeader('Cache-Control', cache);
    res.setHeader('Content-Type', 'application/json');
    if (path === 'ffl') {
      if (r.status === 401 || r.status === 403) {
        res.status(401).json({
          unauthorized: true,
          error: 'ESPN fantasy league is private. Set ESPN_S2 and ESPN_SWID on the Vercel project.',
        });
        return;
      }
      let data;
      try { data = JSON.parse(text); } catch (e) {
        res.status(502).json({ error: 'ESPN fantasy payload was not JSON' });
        return;
      }
      if (!r.ok) {
        res.status(r.status).json({ error: (data && data.message) || 'ESPN fantasy request failed' });
        return;
      }
      res.status(200).json(slimFfl(data, week));
      return;
    }
    if (path === 'roster') {
      let data;
      try { data = JSON.parse(text); } catch (e) { data = null; }
      if (!r.ok || !data) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: 'ESPN roster request failed', players: [] });
        return;
      }
      res.status(200).json({ players: slimRoster(data) });
      return;
    }
    res.status(r.status).send(text);
  } catch (e) {
    res.status(502).json({ error: 'ESPN proxy failed' });
  }
}
