import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { countVisit } from '../lib/visits.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const css = read('app/globals.css');
const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); } }; };

test('visits: a reload or a page change is the same visit, a new session is the next one', () => {
  const local = mem();
  const first = mem();
  assert.equal(countVisit(local, first), 1);
  assert.equal(countVisit(local, first), 1);
  assert.equal(countVisit(local, mem()), 2);
  assert.equal(countVisit({ getItem() { throw new Error('blocked'); } }, mem()), 0);
});

test('Sarge opens only from his button', () => {
  const src = read('components/BookingHost.js');
  assert.doesNotMatch(src, /setOpen\(true\)|shouldAutoOpen/);
  assert.match(src, /onClick=\{\(\) => setOpen\(\(o\) => !o\)\}/);
});

test('motion: bars and chart lines finish within 350ms, stagger included', () => {
  for (const m of css.matchAll(/animation:(?:bar-in|line-draw|tick-draw) (\.\d+)s/g)) assert.ok(Number(m[1]) <= 0.35, m[0]);
  const rate = Number(css.match(/\.rate > span\{[^}]*bar-in (\.\d+)s/)[1]) * 1000;
  const cap = Number(read('components/Look.js').match(/Math\.min\(i \* \d+, (\d+)\)/)[1]);
  assert.ok(rate + cap <= 350);
});

test('phones: hover colors apply only where a pointer can hover', () => {
  // The info tip is the one exception: a tap has to open it.
  const bare = css.split('\n').filter((l) => l.includes(':hover') && !l.includes('@media (hover:hover)') && !l.startsWith('.infotip:hover'));
  assert.deepEqual(bare, []);
});
