/** The parlay runs only during the fantasy league's regular season (Brad, 2026-12-22): after it ends no pick is
 *  required, and nothing counts toward stats or money. The playoffs start the week after LAST_PARLAY_WEEK. */
export const LAST_PARLAY_WEEK = 14;

export const SEASON_OVER_TEXT = `The regular season ended with Week ${LAST_PARLAY_WEEK}. No parlay picks or stakes in the playoffs.`;

/** Week 1 through the last regular-season week. */
export function isParlayWeek(n) {
  return Number(n) >= 1 && Number(n) <= LAST_PARLAY_WEEK;
}

/** True once the NFL clock has moved past the last parlay week. */
export function parlaySeasonOver(nfl) {
  return !!(nfl && Number(nfl.active) > LAST_PARLAY_WEEK);
}

/** The week the parlay pages open on: the NFL week, held at the last parlay week in the playoffs. */
export function parlayFocusWeek(nfl) {
  if (!nfl || !nfl.active) return null;
  return Math.min(Number(nfl.active), LAST_PARLAY_WEEK);
}

/** Only the weeks that count. Later rows stay in the database; the app leaves them out. */
export function trackedWeeks(weeks) {
  return (weeks || []).filter((w) => w && isParlayWeek(w.week));
}
