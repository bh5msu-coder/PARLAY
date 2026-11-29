'use client';
import { useState } from 'react';
import { ident } from '../lib/ident.mjs';
import { findGame, findGameByTeam, gameFor, hostReply } from '../lib/host.mjs';
import { legToForm } from '../lib/pick-form.mjs';
import { statFromText } from '../lib/prop-lines.mjs';

/** Type a bet instead of tapping one: the same reader Sarge uses (lib/host.mjs), so "Bills spread", "NO at CIN
 *  over" or "Burrow over 0.5 INT" fills the pick from the current DraftKings line. It only fills the form; the
 *  confirm bar's Save pick is what saves it. */
export default function TypedBet({ games, week, you, espn, onTap }) {
  const [text, setText] = useState('');
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);

  const read = async (e) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    let books = [];
    try {
      if (statFromText(q) && espn && espn.props) {
        const named = findGame(q);
        const pair = named ? named.game : findGameByTeam(q, games);
        const one = pair ? gameFor(games, pair) : null;
        const list = one ? [one] : (games || []).filter((g) => g && g.pre && g.id);
        books = (await Promise.all(list.map((g) => espn.props(g).then((d) => ({ game: g, props: (d && d.props) || [] })).catch(() => ({ game: g, props: [] }))))).filter((x) => x.props.length);
      }
    } catch (err) { books = []; }
    setBusy(false);
    const r = hostReply(q, { you, active: week }, { roster: ident.parlayRoster(), games: games || [], books });
    if (r.intent !== 'echo' && !r.leg) {
      setReply({ ok: false, lines: ['I read that as a question, not a bet. Try "Bills -3.5", "Bills spread", "NO at CIN over" or "Burrow over 0.5 INT".'] });
      return;
    }
    if (r.leg && r.ok) {
      onTap(Object.assign(legToForm(r.leg, you), { label: r.leg.label }));
      setReply({ ok: true, lines: r.lines.filter((l) => !/^Here is what I read|tap Save pick\.$/.test(l)).concat(['Filled in below. Check it, then tap Save pick.']) });
    } else setReply({ ok: false, lines: r.lines });
  };

  return (
    <form className="typedbet" onSubmit={read}>
      <label className="label" htmlFor="typedbet-input">Type your bet</label>
      <div className="typedbet__row">
        <input id="typedbet-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off"
          placeholder="Bills spread, NO at CIN over, Burrow over 0.5 INT" />
        <button type="submit" className="btn btn--secondary" disabled={busy}>{busy ? 'Reading…' : 'Read it'}</button>
      </div>
      <p className="muted typedbet__hint">No number means the current DraftKings line. A number you type is kept.</p>
      {reply ? <div className={'typedbet__reply' + (reply.ok ? '' : ' typedbet__reply--no')} role="status">{reply.lines.map((l, i) => <p key={i}>{l}</p>)}</div> : null}
    </form>
  );
}
