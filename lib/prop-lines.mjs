/** DraftKings player prop lines from ESPN's free odds feed, and matching a typed prop to one of them.
 *  Pure, so the API route, Sarge and the tests share it.
 *
 *  ESPN's core API (sports.core.api.espn.com/.../odds/100/propBets) lists DraftKings props with the line
 *  ("target") but no price. So a prop picked here carries the book's line and a blank price, which the
 *  manager can fill in. Only the stats lib/grade.mjs can settle from an ESPN box score are offered. */

/** ESPN prop type id → the stat key lib/grade.mjs grades. Anything else (tackles, longest reception,
 *  milestones, quarters) is left out because the box-score grader can't settle it. */
export const PROP_TYPES = { 8: 'passYds', 10: 'passTD', 12: 'rushYds', 13: 'recYds', 14: 'receptions', 15: 'passINT', 29: 'firstTD', 31: 'anyTD' };

export const STAT_LABEL = {
  passYds: 'passing yards', passTD: 'passing TDs', rushYds: 'rushing yards', recYds: 'receiving yards',
  receptions: 'receptions', passINT: 'interceptions thrown', anyTD: 'anytime TD', firstTD: 'first TD',
};

export const TD_KEYS = ['anyTD', 'firstTD'];

/** Prop markets DraftKings offers that the box-score grader can't settle, so the site doesn't take them. */
export const UNGRADED_RE = /\b(tackles?|assists?|sacks?|longest|completions?|attempts?|carries|field goals?|kicking|extra points?|milestones?|1st half|first half|1st quarter|first quarter|overtime|2\+|3\+|two or more|last td)\b/i;

/** ESPN team roster (any shape the site API returns) → Map(athleteId → { name, pos, team }). */
export function rosterIndex(data, team) {
  const out = new Map();
  const groups = (data && data.athletes) || [];
  for (const g of groups) {
    const items = g && Array.isArray(g.items) ? g.items : g ? [g] : [];
    for (const a of items) {
      if (!a || a.id == null) continue;
      const name = String(a.displayName || a.fullName || '').trim();
      if (!name) continue;
      const pos = String((a.position && (a.position.abbreviation || a.position.name)) || '').toUpperCase();
      out.set(String(a.id), { name, pos, team: team || '' });
    }
  }
  return out;
}

function athleteId(item) {
  const ref = item && item.athlete && item.athlete.$ref;
  const m = ref ? String(ref).match(/athletes\/(\d+)/) : null;
  return m ? m[1] : '';
}

function target(item) {
  const c = item && item.current && item.current.target;
  const o = item && item.open && item.open.target;
  const v = c && c.value != null ? c.value : o && o.value != null ? o.value : null;
  const n = v == null ? null : Number(v);
  return Number.isFinite(n) ? n : null;
}

/** propBets items + roster index → [{ player, pos, team, stat, line }], one per player and stat.
 *  TD props have no line (they are yes/no). Over/under props without a line are dropped. */
export function slimPropBets(items, roster) {
  const seen = new Set();
  const out = [];
  for (const it of items || []) {
    const stat = PROP_TYPES[it && it.type && it.type.id];
    if (!stat) continue;
    const who = roster && roster.get(athleteId(it));
    if (!who) continue;
    const key = who.name + '|' + stat;
    if (seen.has(key)) continue;
    const line = TD_KEYS.includes(stat) ? null : target(it);
    if (!TD_KEYS.includes(stat) && line == null) continue;
    seen.add(key);
    out.push({ player: who.name, pos: who.pos, team: who.team, stat, line });
  }
  const order = Object.values(PROP_TYPES);
  return out.sort((a, b) => order.indexOf(a.stat) - order.indexOf(b.stat) || a.player.localeCompare(b.player));
}

/** A prop line → the pick form fields (blankPickForm shape). side: 'over' | 'under' (ignored for TD props). */
export function propLineToForm(game, prop, side, who) {
  if (!game || !prop || !STAT_LABEL[prop.stat]) return null;
  const td = TD_KEYS.includes(prop.stat);
  const s = side === 'under' && !td ? 'under' : 'over';
  const label = td
    ? `${prop.player} ${prop.stat === 'firstTD' ? 'First TD' : 'Anytime TD'}`
    : `${prop.player} ${s === 'under' ? 'Under' : 'Over'} ${prop.line} ${STAT_LABEL[prop.stat]}`;
  return {
    who: who || '', type: 'player', gameAway: game.away, gameHome: game.home, team: '', side: s,
    line: td ? '0.5' : String(prop.line), player: prop.player, stat: prop.stat, odds: '', label,
  };
}

/** Which stat a typed prop names, or ''. Order matters: "pass yds" before "yds", "first td" before "td". */
export function statFromText(text) {
  const t = String(text || '').toLowerCase();
  if (/\bfirst\b.*\b(td|tds|touchdown|scorer)\b|\bfirst td\b|\bftd\b/.test(t)) return 'firstTD';
  if (/\b(ints?|interceptions?|picks? thrown)\b/.test(t)) return 'passINT';
  if (/\b(pass(ing)?)\s*(td|tds|touchdowns?)\b/.test(t)) return 'passTD';
  if (/\b(pass(ing)?)\s*(yds|yards|yd)\b|\bpassing\b/.test(t)) return 'passYds';
  if (/\b(rush(ing)?)\s*(yds|yards|yd)?\b/.test(t)) return 'rushYds';
  if (/\b(rec(eiving)?)\s*(yds|yards|yd)\b|\breceiving\b/.test(t)) return 'recYds';
  if (/\b(receptions?|catches|recs)\b/.test(t)) return 'receptions';
  if (/\banytime\b|\b(td|tds|touchdown)\b|\bscores? a td\b/.test(t)) return 'anyTD';
  return '';
}

function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim(); }

/** The players a text names: a full name, or a last name only when one player on the list has it. */
export function playersInText(text, names) {
  const t = ' ' + norm(text) + ' ';
  const uniq = Array.from(new Set(names || []));
  const full = uniq.filter((n) => t.includes(' ' + norm(n) + ' '));
  if (full.length) return full;
  const byLast = {};
  for (const n of uniq) {
    const parts = norm(n).split(' ').filter((p) => !/^(jr|sr|ii|iii|iv)$/.test(p));
    const last = parts[parts.length - 1];
    if (last && last.length > 2) (byLast[last] = byLast[last] || []).push(n);
  }
  return Object.keys(byLast).filter((l) => t.includes(' ' + l + ' ') && byLast[l].length === 1).map((l) => byLast[l][0]);
}

/** Match a typed prop ("Burrow over 0.5 INT", "Chase under 85.5 rec yds", "Kelce anytime TD") against the
 *  props of one or more games ([{ game, props }]). Returns
 *    { ok: true, game, prop, side, line, typedLine, moved } when exactly one player and stat match,
 *    { ok: false, reason } otherwise, so Sarge never guesses. */
export function matchProp(text, books) {
  const stat = statFromText(text);
  if (!stat) return { ok: false, reason: 'no-stat' };
  const all = [];
  for (const b of books || []) for (const p of (b && b.props) || []) all.push({ game: b.game, prop: p });
  const names = playersInText(text, all.map((x) => x.prop.player));
  if (!names.length) return { ok: false, reason: 'no-player', stat };
  if (names.length > 1) return { ok: false, reason: 'many-players', names, stat };
  const hit = all.find((x) => x.prop.player === names[0] && x.prop.stat === stat);
  if (!hit) return { ok: false, reason: 'no-line', player: names[0], stat };
  const t = String(text || '').toLowerCase();
  const side = /\bunder\b|\bu\s?\d/.test(t) ? 'under' : 'over';
  const m = t.replace(/[+-]\d{3,4}\b/g, ' ').match(/(?:^|[\s(ou])(\d{1,3}(?:\.\d)?)(?=\s|$|[a-z])/);
  const typedLine = m && !TD_KEYS.includes(stat) ? Number(m[1]) : null;
  const line = TD_KEYS.includes(stat) ? null : hit.prop.line;
  // A number the manager typed wins (they may be quoting their own book); no number means the DraftKings line.
  const use = typedLine != null ? typedLine : line;
  return { ok: true, game: hit.game, prop: Object.assign({}, hit.prop, { line: use }), side, line: use, bookLine: line, typedLine, moved: typedLine != null && typedLine !== line };
}

/** Plain words for a prop line, for the read-back. */
export function propText(prop, side) {
  if (!prop) return '';
  if (TD_KEYS.includes(prop.stat)) return `${prop.player} ${prop.stat === 'firstTD' ? 'first TD scorer' : 'anytime TD'}`;
  return `${prop.player} ${side === 'under' ? 'under' : 'over'} ${prop.line} ${STAT_LABEL[prop.stat]}`;
}
