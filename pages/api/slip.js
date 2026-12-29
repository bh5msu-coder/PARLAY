/** POST /api/slip: store a photo of a week's placed bet slip. Commissioner only.
 *  Body (JSON): { pass, week, contentType, data } where data is the image as base64. The browser shrinks
 *  the photo first. The passphrase is checked by holm_parlay_check_pass (rate limited, migration 003);
 *  the file goes to the private bucket holm-slips (migrations 013+015) with the server-only key;
 *  photos are read back through /api/slip-photo, which mints short-lived signed URLs.
 *  Returns { url, path, at }. Nothing about the week changes here: the Commissioner form attaches the
 *  photo to the draft and Save week records it. */
import { SLIP_BUCKET, slipPath, slipPhotoUrl, uploadProblem } from '../../lib/slip-proof.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ivucfpduvaiyxjcqbsqa.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_KEY || 'sb_publishable_l8oekCrp1RalXOZBZjtTNQ_LmR6x-8D';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const SEASON = 2026;

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

async function passOk(pass, forwardedFor) {
  const headers = { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' };
  // Pass the caller's address on so the per-address lockout in check_pass counts them, not Vercel.
  if (forwardedFor) headers['x-forwarded-for'] = String(forwardedFor);
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/holm_parlay_check_pass`, { method: 'POST', headers, body: JSON.stringify({ p_pass: String(pass || '') }) });
  if (!r.ok) return false;
  return (await r.json()) === true;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  if (!SERVICE_KEY) { res.status(503).json({ error: 'Slip uploads are not set up on this deployment (no server key).' }); return; }
  const b = req.body || {};
  const data = typeof b.data === 'string' ? b.data.replace(/^data:[^,]*,/, '') : '';
  const bytes = Buffer.from(data, 'base64');
  const problem = uploadProblem({ week: b.week, contentType: b.contentType, bytes: bytes.length });
  if (problem) { res.status(400).json({ error: problem }); return; }
  try {
    if (!(await passOk(b.pass, req.headers['x-forwarded-for']))) { res.status(401).json({ error: 'Wrong passphrase' }); return; }
    const at = new Date().toISOString();
    const path = slipPath(SEASON, b.week, b.contentType, at);
    const up = await fetch(`${SUPABASE_URL}/storage/v1/object/${SLIP_BUCKET}/${path}`, {
      method: 'POST',
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': b.contentType, 'x-upsert': 'false', 'cache-control': '31536000' },
      body: bytes,
    });
    if (!up.ok) { res.status(502).json({ error: `Storage refused the photo (${up.status})` }); return; }
    res.status(200).json({ url: slipPhotoUrl({ path }), path, at });
  } catch (e) {
    res.status(502).json({ error: 'Upload failed' });
  }
}
