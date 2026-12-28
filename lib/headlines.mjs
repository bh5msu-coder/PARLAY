/** Page headlines written from the records. Each one returns '' or null when the data does not support the sentence,
 *  so a page falls back to a plain title and never states a result nobody recorded. */
import { ordinal } from './week-story.mjs';

const pct = (r) => Math.round(r * 100);

/** "Week 8 came closest" when one busted ticket missed the fewest legs; ties name nobody. */
export function closestTicket(tickets) {
  const done = (tickets || []).filter((t) => t.record && t.result === 'busted' && t.record.win + t.record.loss);
  if (done.length < 2) return null;
  const fewest = Math.min(...done.map((t) => t.record.loss));
  const close = done.filter((t) => t.record.loss === fewest);
  if (close.length !== 1) return null;
  const { win, loss } = close[0].record;
  return { week: close[0].week, hit: win, of: win + loss, slip: close[0].hypotheticalToPay || null };
}

const MANY = { ml: 'Moneylines', spread: 'Spreads', total: 'Game totals', player: 'Player props', sgp: 'Same-game parlays' };
/** "Moneylines hit best" among bet types with at least five decided picks. */
export function bestTypeHead(types) {
  const rows = (types || []).filter((t) => t.n >= 5 && MANY[t.type]).sort((a, b) => b.rate - a.rate);
  return rows.length > 1 && rows[0].rate > rows[1].rate ? `${MANY[rows[0].type]} hit best` : 'Hit rate by bet type';
}

/** "BARD tied for 8th at 45%." from the standings row and its rank label ("8" or "T-8"). */
export function standingLine(name, row, rank, over) {
  if (!row || !(row.hit + row.miss)) return '';
  const tied = String(rank).startsWith('T-');
  const place = ordinal(Number(String(rank).replace('T-', '')));
  const verb = tied ? (over ? 'tied for' : 'is tied for') : over ? 'finished' : 'is';
  return `${name} ${verb} ${place} at ${pct(row.hit / (row.hit + row.miss))}%.`;
}

/** Favorites against underdogs. `fav` and `dog` are [hit, miss]. */
export function favDogHead(fav, dog) {
  const n = (p) => p[0] + p[1];
  if (n(fav) < 5) return 'Favorites and underdogs';
  const f = pct(fav[0] / n(fav));
  if (n(dog) < 5) return `Favorites hit ${f}%`;
  const d = pct(dog[0] / n(dog));
  if (f === d) return `Favorites and underdogs both hit ${f}%`;
  return f > d ? `Favorites beat underdogs, ${f}% to ${d}%` : `Underdogs beat favorites, ${d}% to ${f}%`;
}

const UNIT = { pts: 'points', yds: 'yards' };
/** "0.5 pts" -> { n: 0.5, text: '0.5 points', why: '' }; keeps a note in brackets as `why`. */
export function missMargin(missBy) {
  const m = /^([\d.]+)\s+(?:(?:pass|rush|rec)\s+)?(pts|yds)\s*(?:\((.+)\))?$/.exec(String(missBy || '').trim());
  if (!m) return { n: Infinity, text: String(missBy || ''), why: '' };
  const n = Number(m[1]);
  return { n, text: `${n} ${n === 1 ? UNIT[m[2]].slice(0, -1) : UNIT[m[2]]}`, why: m[3] ? m[3][0].toUpperCase() + m[3].slice(1) : '' };
}

/** Recorded near misses, closest first. */
export function nearMisses(history) {
  return ((history && history.parlays) || [])
    .flatMap((p) => p.legs.filter((l) => l.missBy).map((l) => ({ week: p.week, who: l.who, label: l.label, actual: l.actual || '', ...missMargin(l.missBy) })))
    .sort((a, b) => a.n - b.n || a.week - b.week);
}

/** "Hoss won the last two titles", from [{ year, owner }]. */
export function titleHead(champions, label = (n) => n) {
  const list = (champions || []).slice().sort((a, b) => b.year - a.year);
  if (!list.length) return 'League history';
  let run = 1;
  while (list[run] && list[run].owner === list[0].owner) run += 1;
  const words = ['', '', 'two', 'three', 'four', 'five'];
  return run > 1 ? `${label(list[0].owner)} won the last ${words[run] || run} titles` : `${label(list[0].owner)} won it in ${list[0].year}`;
}
