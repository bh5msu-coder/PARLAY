/** Commissioner pick edits: the commissioner adds or changes any manager's pick from the Commissioner
 *  page. The save goes through /api/pick like any other pick (same validation, same 11-pick auto-commit),
 *  with the passphrase checked on the server. Pure, so the tests import it directly.
 *
 *  Audit trail: the row's source column is 'commish', and leg.source records when it was saved and
 *  what it replaced. The pick history trigger (migration 005) copies every save to
 *  holm_parlay_pick_history, so the Week page's Pick changes card shows the edit as "by the commissioner". */

export const COMMISH_SOURCE = 'commish';

/** The source column for a save. Only a passphrase-checked commissioner save may be 'commish', so a
 *  manager's phone can't pass one off as the commissioner's. Anything else is 'web' or 'whatsapp'. */
export function pickSourceColumn(requested, isCommish) {
  if (isCommish) return COMMISH_SOURCE;
  return requested === 'whatsapp' ? 'whatsapp' : 'web';
}

/** leg.source for a commissioner save: kind, time, and the pick it replaced (label and who saved it). */
export function commishLegSource(prevRow, at) {
  const out = { kind: COMMISH_SOURCE, savedAt: at };
  const prev = prevRow && prevRow.leg;
  if (prev && prev.label) {
    out.replaced = String(prev.label);
    out.replacedSource = (prevRow.source || (prev.source && prev.source.kind) || '') + '';
  }
  return out;
}

/** Who saved a pick, in words, for the Commissioner and Week pages. */
export function sourceWords(source) {
  if (source === COMMISH_SOURCE) return 'by the commissioner';
  if (source === 'whatsapp') return 'from the chat';
  if (source === 'web') return 'on the site';
  if (source === 'ticket') return 'from the placed ticket';
  return source ? String(source) : '';
}

/** One line per roster member for the Commissioner's Picks card: their saved pick (or none) and how
 *  it got there. rows are holm_parlay_picks rows; canon maps any spelling of a name to the roster name. */
export function commishPickRows(roster, rows, canon) {
  const c = canon || ((x) => x);
  const by = new Map();
  for (const r of rows || []) if (r && r.who) by.set(c(r.who), r);
  return (roster || []).map((who) => {
    const r = by.get(who) || null;
    return {
      who,
      row: r,
      label: (r && r.leg && r.leg.label) || '',
      source: (r && r.source) || '',
      at: (r && (r.updated_at || (r.leg && r.leg.source && r.leg.source.savedAt))) || '',
    };
  });
}
