/** Proof that a week's ticket was placed: a slip photo, a commissioner's "placed" mark, or a "never
 *  placed" mark. Pure, so the API route, the Commissioner form and the Week page share one set of rules.
 *
 *  A week carries the proof in two keys that have no column of their own, so they ride in
 *  holm_tickets.extra (lib/week-rows.mjs) and need no table change:
 *    week.slip   = { url, path, at }   the stored photo (private Supabase Storage bucket holm-slips, migrations 013+015;
 *                              url is the same-origin /api/slip-photo link, path is the storage path)
 *    week.missed = true                the ticket was never submitted that week
 *  The ticket state itself stays one of proposed / placed / settled (the holm_tickets check). */

export const SLIP_BUCKET = 'holm-slips';
export const SLIP_MAX_BYTES = 3 * 1024 * 1024; // after the browser shrinks it; Vercel caps a body at 4.5 MB
export const SLIP_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const MISSED_EVIDENCE = 'Not placed. The ticket was never submitted this week.';

/** Check an upload before it is stored. @returns {string|null} the reason it is refused, or null. */
export function uploadProblem({ week, contentType, bytes }) {
  const n = Number(week);
  if (!Number.isInteger(n) || n <= 0 || n > 30) return 'Pick a week between 1 and 30.';
  if (!SLIP_TYPES[contentType]) return 'The slip must be a JPEG, PNG or WebP image.';
  if (!bytes || bytes <= 0) return 'The image is empty.';
  if (bytes > SLIP_MAX_BYTES) return `The image is over ${Math.round(SLIP_MAX_BYTES / 1024 / 1024)} MB.`;
  return null;
}

/** Storage path for a week's slip. A new upload gets a new name, so an old link never shows a new photo. */
export function slipPath(season, week, contentType, now, rand) {
  const stamp = new Date(now || Date.now()).toISOString().replace(/[-:]/g, '').replace(/\..*$/, '');
  // Random suffix: the bucket is private (migration 015) and photos are served by
  // short-lived signed links, so a path should not be guessable from the upload time.
  const suffix = String(rand || Math.random().toString(36).slice(2, 10)).replace(/[^a-z0-9]/gi, '');
  return `${Number(season)}/week-${Number(week)}-${stamp}-${suffix}.${SLIP_TYPES[contentType] || 'jpg'}`;
}

/** Only paths this app creates may be signed. */
export function isSlipPath(path) {
  return typeof path === 'string' && /^\d{4}\/week-\d{1,2}-[A-Za-z0-9-]+\.(jpg|png|webp)$/.test(path);
}

/** Path recorded on a slip, or recovered from a pre-015 public URL. */
export function slipStoredPath(slip) {
  if (!slip) return null;
  if (isSlipPath(slip.path)) return slip.path;
  const m = typeof slip.url === 'string' && slip.url.match(/\/storage\/v1\/object\/public\/holm-slips\/(.+)$/);
  return m && isSlipPath(m[1]) ? m[1] : null;
}

/** Same-origin photo link; /api/slip-photo mints a short-lived signed URL server-side. */
export function slipPhotoUrl(slip) {
  const path = slipStoredPath(slip);
  return path ? `/api/slip-photo?path=${encodeURIComponent(path)}` : null;
}

export function slipPublicUrl(base, path) {
  return `${String(base).replace(/\/$/, '')}/storage/v1/object/public/${SLIP_BUCKET}/${path}`;
}

/** Only links to our own bucket are shown as a slip, so a pasted or edited URL can't point elsewhere. */
export function isSlipUrl(base, url) {
  return typeof url === 'string' && url.startsWith(slipPublicUrl(base, ''));
}

function placedEvidence(week, note) {
  const parts = [];
  if (week.slip && week.slip.url) parts.push(`Slip photo on file (uploaded ${String(week.slip.at || '').slice(0, 10)}).`);
  else parts.push('Marked placed by the commissioner. No slip photo on file.');
  if (note && String(note).trim()) parts.push(String(note).trim());
  return parts.join(' ');
}

/** Proof status of a draft week for the Commissioner form: 'placed' | 'missed' | 'open'. */
export function proofStatus(week) {
  const w = week || {};
  if (w.missed) return 'missed';
  const s = w.ticket && w.ticket.state;
  return s === 'placed' || s === 'settled' ? 'placed' : 'open';
}

/** Set a draft week's proof. Mutates and returns the week. Keeps 'settled' if it was already settled. */
export function applyProof(week, status, note) {
  const w = week;
  const was = w.ticket && w.ticket.state;
  if (status === 'placed') {
    delete w.missed;
    // Re-marking a week that already has its own evidence (chat photos, a receipt) keeps that text.
    const keep = (was === 'placed' || was === 'settled') && !(w.slip && w.slip.url) && !(note && String(note).trim()) && w.ticket.evidence;
    w.ticket = { state: was === 'settled' ? 'settled' : 'placed', evidence: keep ? w.ticket.evidence : placedEvidence(w, note) };
  } else if (status === 'missed') {
    w.missed = true;
    delete w.slip;
    w.ticket = { state: 'proposed', evidence: MISSED_EVIDENCE };
  } else {
    delete w.missed;
    w.ticket = { state: 'proposed', evidence: w.legs && w.legs.length ? 'Picks are listed, but nothing shows the ticket was placed.' : 'No picks recorded.' };
  }
  return w;
}

/** Attach an uploaded photo to a draft week and mark it placed. */
export function attachSlip(week, slip, note) {
  week.slip = { url: slip.url, path: slip.path, at: slip.at };
  return applyProof(week, 'placed', note);
}

/** Short label for the week board. */
export function proofLabel(week) {
  const st = proofStatus(week);
  if (st === 'missed') return 'Not placed';
  if (st === 'placed') return week.slip && week.slip.url ? 'Placed · slip on file' : 'Placed';
  return 'Not placed yet';
}
