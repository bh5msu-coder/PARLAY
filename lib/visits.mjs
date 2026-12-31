/** Counts visits on this device, so the install banner can wait until someone comes back.
 *  One browser session is one visit: moving between pages or reloading does not add to it. */
export const VISITS_KEY = 'hp_visits';

export function countVisit(local, session) {
  try {
    let n = Number(local.getItem(VISITS_KEY)) || 0;
    if (!session.getItem(VISITS_KEY)) {
      n += 1;
      local.setItem(VISITS_KEY, String(n));
      session.setItem(VISITS_KEY, '1');
    }
    return n;
  } catch (e) { return 0; }
}
