import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyProof, attachSlip, isSlipPath, isSlipUrl, MISSED_EVIDENCE, proofLabel, proofStatus, slipPath, slipPhotoUrl, slipPublicUrl, slipStoredPath, uploadProblem, SLIP_MAX_BYTES } from '../lib/slip-proof.mjs';
import { weekToRows, rowsToWeek } from '../lib/week-rows.mjs';
import { deriveTicket, isPlaced } from '../lib/model.mjs';

const BASE = 'https://ivucfpduvaiyxjcqbsqa.supabase.co';
const legs = [{ id: 'a', who: 'Brad', label: 'DEN ML', type: 'ml', game: [] }];

test('uploadProblem refuses bad weeks, types and sizes', () => {
  assert.equal(uploadProblem({ week: 9, contentType: 'image/jpeg', bytes: 1000 }), null);
  assert.match(uploadProblem({ week: 0, contentType: 'image/jpeg', bytes: 1000 }), /week/);
  assert.match(uploadProblem({ week: 'x', contentType: 'image/jpeg', bytes: 1000 }), /week/);
  assert.match(uploadProblem({ week: 9, contentType: 'image/gif', bytes: 1000 }), /JPEG/);
  assert.match(uploadProblem({ week: 9, contentType: 'image/png', bytes: 0 }), /empty/);
  assert.match(uploadProblem({ week: 9, contentType: 'image/png', bytes: SLIP_MAX_BYTES + 1 }), /MB/);
});

test('slipPath is per season and week, and a new upload gets a new name', () => {
  assert.equal(slipPath(2026, 9, 'image/jpeg', '2026-11-29T18:30:05.123Z', 'abc123'), '2026/week-9-20261129T183005-abc123.jpg');
  assert.equal(slipPath(2026, 9, 'image/png', '2026-11-29T18:30:06Z', 'xyz789'), '2026/week-9-20261129T183006-xyz789.png');
  assert.ok(isSlipPath(slipPath(2026, 9, 'image/jpeg')));
});

test('only our bucket counts as a slip link', () => {
  const url = slipPublicUrl(BASE, '2026/week-9-x.jpg');
  assert.equal(url, BASE + '/storage/v1/object/public/holm-slips/2026/week-9-x.jpg');
  assert.ok(isSlipUrl(BASE, url));
  assert.ok(!isSlipUrl(BASE, 'https://evil.example/x.jpg'));
  assert.ok(!isSlipUrl(BASE, undefined));
});

test('attaching a slip marks the week placed and survives the database round trip', () => {
  const w = { week: 9, legs: legs.slice(), ticket: { state: 'proposed', evidence: 'Auto-built from 11 saved picks. Not placed at a sportsbook yet.' } };
  attachSlip(w, { url: slipPublicUrl(BASE, '2026/week-9-x.jpg'), path: '2026/week-9-x.jpg', at: '2026-11-29T18:30:05Z' }, 'Placed by Chas');
  assert.equal(proofStatus(w), 'placed');
  assert.ok(isPlaced(deriveTicket(w)));
  assert.match(w.ticket.evidence, /Slip photo on file \(uploaded 2026-11-29\)\. Placed by Chas/);
  const rows = weekToRows(2026, w);
  assert.equal(rows.ticket.state, 'placed');
  assert.deepEqual(rows.ticket.extra.slip, w.slip);
  const back = rowsToWeek(rows.ticket, rows.legs);
  assert.deepEqual(back.slip, w.slip);
  assert.equal(proofLabel(back), 'Placed · slip on file');
});

test('placed without a slip keeps evidence non-empty (holm_tickets check) and keeps settled', () => {
  const w = { week: 5, legs: legs.slice(), ticket: { state: 'proposed', evidence: 'x' } };
  applyProof(w, 'placed');
  assert.equal(w.ticket.state, 'placed');
  assert.match(w.ticket.evidence, /No slip photo on file/);
  const s = { week: 4, legs: legs.slice(), ticket: { state: 'settled', evidence: 'Slip photo in the chat.' } };
  applyProof(s, 'placed');
  assert.deepEqual(s.ticket, { state: 'settled', evidence: 'Slip photo in the chat.' });
});

test('not placed marks the week missed, drops a slip, and stays a valid ticket state', () => {
  const w = { week: 10, legs: [], slip: { url: 'u' }, ticket: { state: 'placed', evidence: 'x' } };
  applyProof(w, 'missed');
  assert.equal(w.missed, true);
  assert.equal(w.slip, undefined);
  assert.deepEqual(w.ticket, { state: 'proposed', evidence: MISSED_EVIDENCE });
  assert.equal(proofLabel(w), 'Not placed');
  const back = rowsToWeek(weekToRows(2026, w).ticket, []);
  assert.equal(back.missed, true);
  assert.equal(back.ticket.state, 'proposed');
  applyProof(back, 'open');
  assert.equal(back.missed, undefined);
  assert.equal(proofStatus(back), 'open');
});

test('slip photos are served through the signed-link route, old public URLs included', () => {
  assert.equal(slipPhotoUrl({ path: '2026/week-9-20261129T183005-abc123.jpg' }),
    '/api/slip-photo?path=2026%2Fweek-9-20261129T183005-abc123.jpg');
  // Pre-015 rows stored a public URL; the path is recovered from it.
  assert.equal(slipStoredPath({ url: slipPublicUrl(BASE, '2026/week-12-20261201T000000.jpg') }),
    '2026/week-12-20261201T000000.jpg');
  assert.equal(slipPhotoUrl({ url: 'https://evil.example/x.jpg' }), null);
  assert.equal(slipPhotoUrl(null), null);
  assert.ok(!isSlipPath('../secret.jpg'));
  assert.ok(!isSlipPath('2026/week-9-x.gif'));
});
