/** Michigan sportsbook parlay rules (DK / FanDuel / BetMGM style). */
import { PEOPLE } from './roster.mjs';

export const BOOKS = ['DraftKings', 'FanDuel', 'BetMGM', 'Caesars', 'ESPN BET'];

// The roster lives in lib/roster.mjs, shared with the client (lib/ident.mjs).
export { PEOPLE };

export const PARLAY_11 = PEOPLE.filter((p) => p.parlay).map((p) => p.name);

function identKey(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

const PERSON_BY_KEY = {};
for (const p of PEOPLE) {
  for (const a of [p.name, p.nick, ...(p.aliases || [])]) {
    const k = identKey(a);
    if (k && !PERSON_BY_KEY[k]) PERSON_BY_KEY[k] = p;
  }
}

/** Nicknames that also work as names: the commissioner's ({ 'Full Name': 'Nick' }, league settings) and
 *  Claude's (data/nicknames.json, { id: { nickname } }). A nickname never takes a spelling another manager
 *  already owns (name, short nick, alias), and a spelling two managers share points at neither.
 *  Returns Map(key -> canonical name), for strictWho / canonicalWho. */
export function nicknameAliases(commish, titles) {
  const claims = new Map();
  const claim = (nick, name) => {
    const k = identKey(nick);
    if (!k || !name || PERSON_BY_KEY[k]) return;
    if (!claims.has(k)) claims.set(k, new Set());
    claims.get(k).add(name);
  };
  for (const [name, nick] of Object.entries(commish || {})) claim(nick, strictWho(name));
  for (const [id, entry] of Object.entries((titles && titles.people) || {})) {
    const p = PEOPLE.find((x) => x.id === id);
    if (p && entry) claim(entry.nickname, p.name);
  }
  const out = new Map();
  for (const [k, names] of claims) if (names.size === 1) out.set(k, [...names][0]);
  return out;
}

/** Exact roster lookup: full name, nickname or alias only (no fuzzy or substring matching).
 *  `extra` (from nicknameAliases) adds nicknames. Returns the canonical name, or '' when the name is
 *  not a known manager. */
export function strictWho(name, extra) {
  const k = identKey(name);
  const p = PERSON_BY_KEY[k];
  if (p) return p.name;
  return (extra && extra.get(k)) || '';
}

export function canonicalWho(name, roster, extra) {
  if (name == null || name === '') return '';
  const p = PERSON_BY_KEY[identKey(name)];
  if (p) return p.name;
  const nick = extra && extra.get(identKey(name));
  if (nick) return nick;
  const trimmed = String(name).trim();
  if (roster && roster.length) {
    const hit = roster.find((n) => identKey(n) === identKey(trimmed));
    if (hit) return hit;
  }
  return trimmed;
}

export function gameKey(game) {
  const g = (game || []).map((t) => String(t || '').toUpperCase()).filter(Boolean);
  if (g.length < 2) return '';
  return g.slice().sort().join('|');
}

export function marketKey(leg) {
  const g = gameKey(leg.game);
  const type = leg.type;
  if (type === 'ml') return [g, 'ml', String(leg.team || '').toUpperCase()].join(':');
  if (type === 'spread') return [g, 'spread', String(leg.team || '').toUpperCase(), String(leg.line)].join(':');
  if (type === 'total') return [g, 'total', String(leg.side || '').toLowerCase(), String(leg.line)].join(':');
  if (type === 'first') return [g, 'first', String(leg.team || '').toUpperCase()].join(':');
  // A touchdown prop is yes or no, so a typed one with no number is the same market as the one-tap one (0.5).
  if (type === 'player' && TD_STATS.includes(leg.stat)) return [g, 'player', String(leg.player || '').toLowerCase(), String(leg.stat)].join(':');
  if (type === 'player') return [g, 'player', String(leg.player || '').toLowerCase(), String(leg.stat), String(leg.side || 'over'), String(leg.line)].join(':');
  return [g, type, String(leg.label || '')].join(':');
}

export const TD_STATS = ['anyTD', 'firstTD'];

export function validatePick(leg, who, roster) {
  const errors = [];
  const canon = canonicalWho(who, roster);
  if (!who) errors.push('Pick a manager');
  else if (roster && roster.length && !roster.includes(canon)) errors.push('Not a parlay participant (Heller sits)');
  if (!leg || !leg.type) errors.push('Choose a market');
  const g = (leg && leg.game) || [];
  if (g.filter(Boolean).length < 2) errors.push('Need both teams');
  if (leg && (leg.type === 'ml' || leg.type === 'spread' || leg.type === 'first') && !leg.team) errors.push('Pick a team');
  if (leg && leg.type === 'spread' && (leg.line === '' || leg.line == null || isNaN(Number(leg.line)))) errors.push('Spread needs a line');
  if (leg && leg.type === 'total') {
    if (!['over', 'under'].includes(String(leg.side || '').toLowerCase())) errors.push('Over or under');
    if (leg.line === '' || leg.line == null || isNaN(Number(leg.line))) errors.push('Total needs a line');
  }
  if (leg && leg.type === 'player') {
    if (!leg.player) errors.push('Player name');
    if (!leg.stat) errors.push('Player stat');
    // A touchdown prop is yes or no, so it needs no number (it grades as over 0.5).
    if (!TD_STATS.includes(leg.stat) && (leg.line === '' || leg.line == null || isNaN(Number(leg.line)))) errors.push('Prop needs a line');
  }
  if (!leg || !leg.label) errors.push('Add a short label (e.g. Broncos ML)');
  return errors;
}

/** A leg's id comes from its week and manager, so rebuilding the ticket from the same picks gives the
 *  same ids. Grade overrides and locked results are stored by leg id, so a random id here used to drop
 *  them every time anyone saved a pick. */
export function stableLegId(week, who) {
  const p = PERSON_BY_KEY[identKey(who)];
  const tail = p ? p.id : identKey(who) || 'unknown';
  return (week ? 'w' + week : 'l') + '-' + tail;
}

/** Same-game parlay id from the game itself (e.g. sgp-det-min), so it stays put when picks change order. */
export function sgpId(gk) {
  return 'sgp-' + String(gk || '').toLowerCase().split('|').join('-');
}

/** opts.week names the week, for stable leg ids (`w9-brad`). Without it ids are `l-brad`. */
export function assembleTicket(submissions, roster, opts) {
  const week = opts && opts.week ? Number(opts.week) : null;
  const wanted = [];
  const seenWanted = new Set();
  for (const n of (roster && roster.length ? roster : PARLAY_11)) {
    const c = canonicalWho(n, roster);
    if (!c || seenWanted.has(c)) continue;
    seenWanted.add(c);
    wanted.push(c);
  }
  const byWho = {};
  for (const s of submissions || []) {
    if (!s || !s.who) continue;
    const who = canonicalWho(s.who, wanted);
    byWho[who] = Object.assign({}, s, { who, leg: Object.assign({}, s.leg || {}, { who }) });
  }
  const missing = wanted.filter((n) => !byWho[n]);
  const extras = Object.keys(byWho).filter((n) => wanted.length && !wanted.includes(n));
  const legs = wanted.map((who) => byWho[who]).filter(Boolean).map((s) => s.leg);
  const pickErrors = {};
  for (const s of Object.values(byWho)) {
    const err = validatePick(s.leg, s.who, wanted);
    if (err.length) pickErrors[s.who] = err;
  }

  const issues = [];
  if (extras.length) issues.push({ level: 'error', text: `Not in the 11: ${extras.join(', ')}` });
  if (missing.length) issues.push({ level: 'warn', text: `Still need picks from ${missing.join(', ')}`, names: missing, lead: 'Still need picks from' });

  const keys = {};
  for (const s of Object.values(byWho)) {
    const k = marketKey(s.leg || {});
    if (!k) continue;
    keys[k] = keys[k] || [];
    keys[k].push(s.who);
  }
  for (const [k, names] of Object.entries(keys)) {
    if (names.length > 1) {
      issues.push({
        level: 'error',
        text: `${names.join(' & ')} picked the same market. Michigan books will not let the group parlay a duplicate leg. One of you has to switch.`,
      });
    }
  }

  const byGame = {};
  for (const s of Object.values(byWho)) {
    const gk = gameKey(s.leg && s.leg.game);
    if (!gk) continue;
    byGame[gk] = byGame[gk] || [];
    byGame[gk].push(s);
  }

  const groups = {};
  const outLegs = [];
  for (const s of wanted.map((w) => byWho[w]).filter(Boolean)) {
    const leg = Object.assign({}, s.leg, { who: s.who });
    leg.id = s.leg.id || stableLegId(week, s.who);
    delete leg.group;
    outLegs.push(leg);
  }
  for (const [gk, members] of Object.entries(byGame)) {
    if (members.length < 2) continue;
    const gid = sgpId(gk);
    groups[gid] = {
      label: members.length + ' pick SGP',
      odds: '',
      note: 'Priced as one leg at DraftKings / FanDuel / BetMGM',
    };
    issues.push({
      level: 'info',
      text: `${members.map((m) => m.who.split(' ')[0]).join(', ')} are on ${members[0].leg.game.join(' at ')} — grouped as a same-game parlay so the book accepts the ticket.`,
    });
    for (const leg of outLegs) {
      if (gameKey(leg.game) === gk) leg.group = gid;
    }
  }

  const complete = missing.length === 0 && wanted.length >= 11
    && extras.length === 0
    && Object.keys(pickErrors).length === 0
    && !issues.some((i) => i.level === 'error');

  return {
    complete,
    missing,
    pickErrors,
    issues,
    legs: outLegs,
    groups,
    count: Object.keys(byWho).length,
    need: wanted.length || 11,
  };
}

export function slipText(ticket, week) {
  const lines = [`Our Holm League · Week ${week} · parlay ($10)` + (ticket.complete === false ? ` · ${ticket.count} of ${ticket.need} picks in` : '')];
  const grouped = new Set();
  for (const leg of ticket.legs || []) {
    if (leg.group && ticket.groups[leg.group] && !grouped.has(leg.group)) {
      grouped.add(leg.group);
      const members = ticket.legs.filter((l) => l.group === leg.group);
      lines.push(`${ticket.groups[leg.group].label} · ${members[0].game.join(' at ')}`);
      for (const m of members) lines.push(`  - ${m.who}: ${m.label}`);
    } else if (!leg.group) {
      lines.push(`${leg.who}: ${leg.label} (${(leg.game || []).join(' at ')})`);
    }
  }
  lines.push('Place as ONE parlay at any book (boosts encouraged). Same-game legs go in as an SGP. Post a screenshot of the slip.');
  return lines.join('\n');
}

function nickMap(roster) {
  const map = {};
  for (const p of PEOPLE) {
    for (const a of [p.name, p.nick, ...(p.aliases || [])]) {
      map[a.toLowerCase()] = p.name;
      map[identKey(a)] = p.name;
    }
  }
  for (const n of roster || []) {
    const canon = canonicalWho(n, roster) || n;
    map[n.toLowerCase()] = canon;
    map[n.split(' ')[0].toLowerCase()] = canon;
    map[identKey(n)] = canon;
  }
  return map;
}

export function parseWhatsApp(text, roster) {
  const names = nickMap(roster);
  const picks = [];
  const chunks = String(text || '').split(/\n{2,}/);
  const lines = String(text || '').split(/\n/);

  const tryLine = (raw) => {
    const line = raw.replace(/^\[?\d{1,2}:\d{2}.*?\]\s*/, '').replace(/^[^:]+:\s/, (m) => m);
    // HOLM PICK block
    return line;
  };

  // Structured blocks
  const blockRe = /HOLM PICK\s+W?(\d+)?\s*[\s\S]*?Who:\s*(.+)\s*Game:\s*(.+)\s*Type:\s*(.+)\s*Pick:\s*(.+)\s*(?:Odds:\s*(.+))?/gi;
  let m;
  const src = String(text || '');
  while ((m = blockRe.exec(src))) {
    const who = resolveWho(m[2], names);
    const game = parseGame(m[3]);
    const type = parseType(m[4]);
    const pick = m[5].trim();
    const odds = parseOdds(m[6]);
    picks.push(blockToLeg(who, game, type, pick, odds));
  }
  if (picks.length) return picks.filter((p) => p.who);

  // One-liners: "Brad | Broncos ML | DEN at ARI | -110" or "Brad: DEN ML DEN at ARI"
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || /joined|left|image omitted|waiting for this message/i.test(line)) continue;
    const cleaned = line.replace(/^\[?\d{1,2}:\d{2}[^\]]*\]\s*/, '');
    const pipe = cleaned.split('|').map((s) => s.trim());
    let who, rest, game, label, odds;
    if (pipe.length >= 3) {
      who = resolveWho(pipe[0].replace(/:$/, ''), names);
      label = pipe[1];
      game = parseGame(pipe[2]);
      odds = parseOdds(pipe[3]);
    } else {
      const colon = cleaned.match(/^([^:]{2,40}):\s*(.+)$/);
      if (!colon) continue;
      who = resolveWho(colon[1], names);
      rest = colon[2];
      odds = parseOdds((rest.match(/([+-]\d{3,})/) || [])[1]);
      game = parseGame(rest);
      label = rest.replace(/[A-Z]{2,3}\s*(at|@)\s*[A-Z]{2,3}/i, '').replace(/[+-]\d{3,}/, '').trim();
    }
    if (!who) continue;
    const type = parseType(label || rest || '');
    const team = (label || '').match(/\b([A-Z]{2,3})\b/);
    picks.push({
      who,
      source: 'whatsapp',
      leg: {
        type: type || 'ml',
        label: label || 'Pick',
        game: game || ['', ''],
        team: team ? team[1] : '',
        odds: odds || '',
        side: /under/i.test(label || '') ? 'under' : /over/i.test(label || '') ? 'over' : 'over',
        line: numberIn(label || rest || ''),
        player: type === 'player' ? guessPlayer(label) : '',
        stat: type === 'player' ? guessStat(label) : 'anyTD',
      },
    });
  }
  return picks.filter((p) => p.who);
}

function resolveWho(s, names) {
  const raw = String(s || '').trim();
  const fromPeople = canonicalWho(raw);
  if (fromPeople && PERSON_BY_KEY[identKey(raw)]) return fromPeople;
  const k = raw.toLowerCase().replace(/[^a-z0-9 ]/g, '');
  if (names[k]) return names[k];
  const compact = identKey(raw);
  if (names[compact]) return names[compact];
  const first = k.split(' ')[0];
  if (names[first]) return names[first];
  for (const [alias, n] of Object.entries(names)) {
    if (k.includes(alias) || alias.includes(k)) return n;
  }
  return fromPeople || '';
}

export function parseGame(s) {
  const m = String(s || '').toUpperCase().match(/\b([A-Z]{2,3})\s*(?:AT|@)\s*([A-Z]{2,3})\b/);
  return m ? [m[1], m[2]] : ['', ''];
}

export function parseType(s) {
  const t = String(s || '').toLowerCase();
  if (/scores? first|first to score|first score\b/.test(t)) return 'first';
  if (/spread|cover|-?\d+\.5/.test(t) && !/over|under/.test(t)) return 'spread';
  if (/over|under|total|o\/u/.test(t)) return 'total';
  if (/anytime|\btds?\b|yards|\bpass|\brec|\brush|\bints?\b|intercept|prop/.test(t)) return 'player';
  return 'ml';
}

export function parseOdds(s) {
  if (s == null || s === '') return '';
  const n = Number(String(s).replace(/[^0-9+-]/g, ''));
  return isNaN(n) ? '' : n;
}

export function numberIn(s) {
  const m = String(s).match(/-?\d+\.?\d*/);
  return m ? Number(m[0]) : '';
}

export function guessPlayer(label) {
  return String(label || '').replace(/over|under|anytime|\bfirst\b|\bscorer\b|\btd\b|yards|pass|rec|rush|\d+.*/ig, '').replace(/\s+/g, ' ').trim();
}

export function guessStat(label) {
  const t = String(label || '').toLowerCase();
  if (/\bfirst\b/.test(t) && /\btds?\b|touchdown|scorer/.test(t)) return 'firstTD';
  if (/pass yds|passing yards/.test(t)) return 'passYds';
  if (/rush/.test(t)) return 'rushYds';
  if (/rec yds|receiving/.test(t)) return 'recYds';
  if (/\bints?\b|intercept/.test(t)) return 'passINT';
  if (/reception/.test(t)) return 'receptions';
  if (/pass td/.test(t)) return 'passTD';
  return 'anyTD';
}

export function blockToLeg(who, game, type, pick, odds) {
  const side = /under/i.test(pick) ? 'under' : 'over';
  return {
    who,
    source: 'whatsapp',
    leg: {
      type,
      label: pick,
      game,
      team: type !== 'total' && type !== 'player' ? (pick.match(/\b([A-Z]{2,3})\b/) || [null, ''])[1] : '',
      odds,
      side,
      line: numberIn(pick),
      player: type === 'player' ? guessPlayer(pick) : '',
      stat: type === 'player' ? guessStat(pick) : 'anyTD',
    },
  };
}
