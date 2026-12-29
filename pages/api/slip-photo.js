/** GET /api/slip-photo?path=2026/week-9-....jpg — redirect to a short-lived signed URL
 *  for a slip photo in the private holm-slips bucket (migration 015). The service key
 *  stays server-side; only paths this app creates (lib/slip-proof.mjs isSlipPath) are
 *  signed, and new paths carry a random suffix so they cannot be guessed. */
import { SLIP_BUCKET, isSlipPath } from '../../lib/slip-proof.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://ivucfpduvaiyxjcqbsqa.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const EXPIRES_IN = 3600; // seconds

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.status(405).json({ error: 'GET only' }); return; }
  const path = req.query && req.query.path;
  if (!isSlipPath(path)) { res.status(400).json({ error: 'Bad slip path' }); return; }
  if (!SERVICE_KEY) { res.status(503).json({ error: 'Slip photos are not set up on this deployment (no server key).' }); return; }
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/${SLIP_BUCKET}/${path}`, {
      method: 'POST',
      headers: { apikey: SERVICE_KEY, Authorization: 'Bearer ' + SERVICE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: EXPIRES_IN }),
    });
    if (!r.ok) { res.status(502).json({ error: `Storage refused to sign the photo (${r.status})` }); return; }
    const out = await r.json();
    if (!out.signedURL) { res.status(502).json({ error: 'Storage returned no signed link' }); return; }
    res.writeHead(302, { Location: SUPABASE_URL + '/storage/v1' + out.signedURL });
    res.end();
  } catch (e) {
    res.status(502).json({ error: 'Could not load the slip photo' });
  }
}
