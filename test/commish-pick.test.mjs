import assert from 'node:assert/strict';
import test from 'node:test';
import { PARLAY_11 } from '../lib/ticket.mjs';
import handler from '../pages/api/pick.js';
import { commishLegSource, commishPickRows, pickSourceColumn, sourceWords } from '../lib/commish-pick.mjs';

const ok = (d, status = 200) => ({ ok: status < 400, status, async json() { return d; }, async text() { return JSON.stringify(d); } });
const SAVED = [{ who: 'Brad Holm', source: 'web', updated_at: '2026-12-01T10:00:00.000Z', leg: { type: 'ml', team: 'KC', label: 'KC ML', game: ['KC', 'LV'] } }];
const NEW_LEG = { type: 'ml', team: 'LV', label: 'LV ML', game: ['KC', 'LV'] };

/** Run one POST against /api/pick with Supabase and ESPN mocked. passOk: what check_pass answers. */
async function post(body, { passOk = true, week = [] } = {}) {
  const posts = [];
  const prev = global.fetch;
  global.fetch = async (url, opts) => {
    const u = String(url);
    if (opts && opts.method === 'POST') {
      const b = JSON.parse(opts.body);
      posts.push({ u, body: b, headers: opts.headers });
      if (u.includes('holm_parlay_check_pass')) return ok(passOk);
      return ok(Array.isArray(b) ? b : [b]);
    }
    if (u.includes('holm_tickets')) return ok(week);
    if (u.includes('holm_parlay_picks')) return ok(SAVED);
    if (u.includes('site.api.espn.com')) return ok({ events: [] });
    return ok([]);
  };
  const res = { statusCode: 200, setHeader() {}, status(n) { this.statusCode = n; return this; }, send(t) { this.body = JSON.parse(t); return this; }, end() { return this; } };
  try { await handler({ method: 'POST', query: {}, headers: { 'x-forwarded-for': '9.9.9.9' }, body }, res); } finally { global.fetch = prev; }
  return { res, posts, pick: posts.find((p) => p.u.includes('holm_parlay_picks')) };
}

test('commissioner save: needs the passphrase, nothing is written without it', async () => {
  const { res, posts } = await post({ week: 13, who: 'Brad Holm', leg: NEW_LEG, commish: true, pass: 'nope' }, { passOk: false });
  assert.equal(res.statusCode, 401);
  assert.equal(posts.length, 1, 'only the passphrase check ran');
  assert.equal(posts[0].body.p_pass, 'nope');
  assert.equal(posts[0].headers['x-forwarded-for'], '9.9.9.9', 'the lockout counts the caller, not Vercel');
  const none = await post({ week: 13, who: 'Brad Holm', leg: NEW_LEG, commish: true });
  assert.equal(none.res.statusCode, 401);
  assert.equal(none.posts.length, 0, 'no passphrase, no database call');
});

test('commissioner save: changes a pick, records source commish and what it replaced', async () => {
  const { res, pick } = await post({ week: 13, who: 'Brad Holm', leg: NEW_LEG, commish: true, pass: 'right' });
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(pick.body.who, 'Brad Holm');
  assert.equal(pick.body.source, 'commish');
  assert.equal(pick.body.leg.label, 'LV ML');
  assert.equal(pick.body.leg.source.kind, 'commish');
  assert.equal(pick.body.leg.source.replaced, 'KC ML');
  assert.equal(pick.body.leg.source.replacedSource, 'web');
});

test('commissioner save: adds a pick for a manager with none', async () => {
  const who = PARLAY_11.find((n) => n !== 'Brad Holm');
  const { res, pick } = await post({ week: 13, who, leg: NEW_LEG, commish: true, pass: 'right' });
  assert.equal(res.statusCode, 200);
  assert.equal(pick.body.who, who);
  assert.equal(pick.body.source, 'commish');
  assert.equal(pick.body.leg.source.replaced, undefined);
});

test('commissioner save: a placed week is refused and points to the Ticket tab', async () => {
  const week = [{ season: 2026, week: 13, state: 'placed', updated_at: '2026-12-01T00:00:00Z' }];
  const { res, pick } = await post({ week: 13, who: 'Brad Holm', leg: NEW_LEG, commish: true, pass: 'right' }, { week });
  assert.equal(res.statusCode, 409);
  assert.match(res.body.error, /placed.*Ticket tab/);
  assert.equal(pick, undefined, 'no pick written');
});

test('a manager cannot pass a save off as the commissioner', async () => {
  const { res, pick } = await post({ week: 13, who: 'Brad Holm', leg: NEW_LEG, source: 'commish' });
  assert.equal(res.statusCode, 200);
  assert.equal(pick.body.source, 'web');
  assert.equal(pick.body.leg.source.kind, 'web');
  const forged = await post({ week: 13, who: 'Brad Holm', leg: Object.assign({}, NEW_LEG, { source: { kind: 'commish' } }) });
  assert.equal(forged.pick.body.leg.source.kind, 'web');
});

test('commish-pick helpers', () => {
  assert.equal(pickSourceColumn('commish', false), 'web');
  assert.equal(pickSourceColumn('whatsapp', false), 'whatsapp');
  assert.equal(pickSourceColumn('web', true), 'commish');
  assert.deepEqual(commishLegSource(null, 't'), { kind: 'commish', savedAt: 't' });
  assert.equal(sourceWords('commish'), 'by the commissioner');
  assert.equal(sourceWords('whatsapp'), 'from the chat');
  const rows = commishPickRows(['A', 'B'], [{ who: 'a', source: 'web', leg: { label: 'KC ML' }, updated_at: 'x' }], (n) => n.toUpperCase());
  assert.deepEqual(rows.map((r) => [r.who, r.label, r.source]), [['A', 'KC ML', 'web'], ['B', '', '']]);
});
