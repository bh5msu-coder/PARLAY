'use client';
import { useEffect, useState } from 'react';
import { ident, whoLabel } from '../lib/ident.mjs';
import { isParlayWeek, LAST_PARLAY_WEEK } from '../lib/parlay-season.mjs';
import { blankPickForm, formToLeg, legToForm, openPickWeek, STAT_OPTS } from '../lib/pick-form.mjs';
import { validatePick } from '../lib/ticket.mjs';
import { PICK_API, toast } from '../lib/clients.mjs';
import { commishPickRows, sourceWords } from '../lib/commish-pick.mjs';

const MARKETS = [['ml', 'Moneyline'], ['spread', 'Spread'], ['total', 'Total'], ['player', 'Player prop'], ['first', 'Scores first']];
const when = (iso) => {
  if (!iso) return '';
  try { return new Date(iso).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'America/Chicago' }) + ' CT'; } catch (e) { return ''; }
};

/** The pick form for one manager. Changing the bet clears an untouched label so it is rebuilt from the
 *  new fields; a label the commissioner typed is kept. */
function PickForm({ form, games, onChange, onSave, onCancel, busy, nextName }) {
  const f = form;
  const set = (k, v) => {
    const next = Object.assign({}, f, { [k]: v });
    if (k === 'label') next.labelTouched = true;
    else if (!f.labelTouched) next.label = '';
    onChange(next);
  };
  const tdProp = f.type === 'player' && (f.stat === 'anyTD' || f.stat === 'firstTD');
  const gameValue = f.gameAway && f.gameHome ? f.gameAway + '|' + f.gameHome : '';
  const listed = games.some((g) => g.away + '|' + g.home === gameValue);
  return (
    <div className="cpick__form">
      <div className="row">
        {games.length ? (
          <div className="field"><label htmlFor="cp-game">Game</label>
            <select id="cp-game" value={listed ? gameValue : ''} onChange={(e) => { const [a, h] = e.target.value.split('|'); onChange(Object.assign({}, f, { gameAway: a || '', gameHome: h || '' })); }}>
              <option value="">{gameValue && !listed ? `${f.gameAway} at ${f.gameHome} (not on this week's slate)` : 'Select NFL game'}</option>
              {games.map((g) => <option key={g.away + '|' + g.home} value={g.away + '|' + g.home}>{g.detail + (g.pre ? '' : ' · kicked off')}</option>)}
            </select>
          </div>
        ) : (
          <div className="field" role="group" aria-label="Game"><span className="field__label">Game (away at home)</span>
            <div className="inline">
              <input type="text" aria-label="Away team" placeholder="NE" style={{ width: 80 }} value={f.gameAway} onChange={(e) => onChange(Object.assign({}, f, { gameAway: e.target.value.toUpperCase() }))} />
              <span className="muted">at</span>
              <input type="text" aria-label="Home team" placeholder="CHI" style={{ width: 80 }} value={f.gameHome} onChange={(e) => onChange(Object.assign({}, f, { gameHome: e.target.value.toUpperCase() }))} />
            </div>
          </div>
        )}
        <div className="field"><label htmlFor="cp-type">Market</label>
          <select id="cp-type" value={f.type} onChange={(e) => set('type', e.target.value)}>{MARKETS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        </div>
      </div>
      <div className="row">
        {f.type === 'ml' || f.type === 'spread' || f.type === 'first' ? <div className="field"><label htmlFor="cp-team">Team</label><input id="cp-team" type="text" placeholder={f.gameAway || 'KC'} value={f.team} onChange={(e) => set('team', e.target.value.toUpperCase())} /></div> : null}
        {f.type === 'player' ? <div className="field"><label htmlFor="cp-player">Player (ESPN spelling)</label><input id="cp-player" type="text" placeholder="Patrick Mahomes" value={f.player} onChange={(e) => set('player', e.target.value)} /></div> : null}
        {f.type === 'player' ? <div className="field"><label htmlFor="cp-stat">Stat</label><select id="cp-stat" value={f.stat} onChange={(e) => set('stat', e.target.value)}>{STAT_OPTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></div> : null}
        {f.type === 'total' || (f.type === 'player' && !tdProp) ? <div className="field"><label htmlFor="cp-side">Side</label><select id="cp-side" value={f.side} onChange={(e) => set('side', e.target.value)}><option value="over">Over</option><option value="under">Under</option></select></div> : null}
        {f.type === 'spread' || f.type === 'total' || (f.type === 'player' && !tdProp) ? <div className="field"><label htmlFor="cp-line">Line</label><input id="cp-line" type="number" step="any" value={f.line} onChange={(e) => set('line', e.target.value)} /></div> : null}
      </div>
      <div className="row">
        <div className="field"><label htmlFor="cp-label">Label on the ticket</label><input id="cp-label" type="text" placeholder={(f.team || f.player || f.line !== '') ? formToLeg(Object.assign({}, f, { label: '' })).label : 'Chiefs ML'} value={f.label} onChange={(e) => set('label', e.target.value)} /></div>
        <div className="field"><label htmlFor="cp-odds">Price (optional)</label><input id="cp-odds" type="number" placeholder="-110" value={f.odds} onChange={(e) => set('odds', e.target.value)} /></div>
      </div>
      <div className="inline">
        <button className="btn btn--primary" type="button" onClick={() => onSave(false)} disabled={busy}>{busy ? 'Saving…' : `Save ${ident.nick(f.who) || 'pick'}'s pick`}</button>
        {nextName ? <button className="btn btn--secondary" type="button" onClick={() => onSave(true)} disabled={busy}>{`Save, then add ${nextName}`}</button> : null}
        <button className="btn btn--ghost" type="button" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </div>
  );
}

/** Commissioner: add or change any manager's pick for a week. Saves go through /api/pick with the
 *  passphrase, so they follow the same rules as a manager's own save and show in Pick changes as
 *  made by the commissioner. A placed or locked week is fixed on the Ticket tab instead. */
export default function CommishPicks({ store, onTicket }) {
  const { state } = store;
  // The current week: the one taking picks now (ESPN's active week), never the last finished one.
  const openWeek = openPickWeek(state.weeks, state.nfl);
  const [week, setWeek] = useState(openWeek || LAST_PARLAY_WEEK);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const roster = ident.parlayRoster();
  const record = state.weeks.find((w) => w.week === week) || null;
  const frozen = !!(record && (record.locked || (record.ticket && ['placed', 'settled'].includes(record.ticket.state))));
  const games = week === state.pick.week ? (state.pick.games || []) : [];

  const load = async (w) => {
    setErr('');
    try {
      const r = await fetch(`${PICK_API}?week=${w}`, { cache: 'no-store' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setErr(d.error || 'Could not load picks'); setRows([]); return; }
      setRows(d.picks || []);
    } catch (e) { setErr('Could not load picks'); setRows([]); }
  };
  useEffect(() => { setRows(null); setForm(null); load(week); }, [week]);

  const list = commishPickRows(roster, rows || [], (n) => ident.canonical(n));
  const have = list.filter((p) => p.label).length;
  const firstMissing = list.find((p) => !p.label) || null;
  const weeks = Array.from(new Set(state.weeks.map((w) => w.week).concat([openWeek]).filter(isParlayWeek))).sort((a, b) => b - a);

  const edit = (p) => {
    const base = p.row ? legToForm(p.row.leg, p.who) : blankPickForm(p.who);
    setForm(Object.assign(base, { labelTouched: false }));
  };
  /** The next manager after `who` (roster order, wrapping) with no pick yet, or null. */
  const nextMissing = (who, picksNow) => {
    const lst = commishPickRows(roster, picksNow, (n) => ident.canonical(n));
    const i = lst.findIndex((p) => p.who === who);
    const order = lst.slice(i + 1).concat(lst.slice(0, Math.max(i, 0)));
    return order.find((p) => !p.label && p.who !== who) || null;
  };
  const save = async (thenNext) => {
    const who = form.who;
    const leg = formToLeg(form);
    const errs = validatePick(leg, who, roster);
    if (errs.length) { toast(errs[0]); return; }
    setBusy(true);
    try {
      const r = await fetch(PICK_API, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ week, who, leg, commish: true, pass: state.admin.pass }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { toast(d.error || 'Save failed (' + r.status + ')'); setBusy(false); return; }
      const name = ident.nick(who) || who;
      toast(d.warning ? `${name}: ${d.warning}` : d.committed ? `${name}'s pick saved. All 11 in, ticket rebuilt` : `${name}'s pick saved`);
      const picksNow = d.picks || rows;
      setRows(picksNow);
      const nxt = thenNext ? nextMissing(who, picksNow) : null;
      setForm(nxt ? Object.assign(blankPickForm(nxt.who), { labelTouched: false }) : null);
      if (week === state.pick.week) await store.loadPicks(week).catch(() => {});
      if (d.committed) await store.loadData();
      store.emit();
    } catch (e) { toast('Save failed: ' + e.message); }
    setBusy(false);
  };

  return (
    <section className="card" id="commish-picks">
      <div className="card__head"><h2>Picks</h2><span className="sub">{rows ? `Week ${week} · ${have} of ${roster.length} in` : `Week ${week}`}</span></div>
      <div className="card__body form">
        <div className="inline">
          <label htmlFor="cp-week" className="muted">Week</label>
          <select id="cp-week" value={String(week)} onChange={(e) => setWeek(Number(e.target.value))}>
            {weeks.map((n) => <option key={n} value={String(n)}>{'Week ' + n + (n === openWeek ? ' (open)' : '')}</option>)}
          </select>
        </div>
        <p className="muted small">For anyone who can’t get on the site: add or change their pick here. It saves to the board like their own, and Pick changes on the week shows it was you.</p>
        {frozen ? (
          <div className="rules rules--info">{`Week ${week}'s ticket is ${record.locked ? 'locked' : 'placed'}, so its picks are final. Change a leg on the ticket instead. `}
            {onTicket ? <button className="btn btn--secondary btn--sm" type="button" onClick={onTicket}>Open Ticket</button> : null}
          </div>) : null}
        {!frozen && rows && !form && firstMissing ? (
          <div className="inline"><button className="btn btn--primary" type="button" onClick={() => edit(firstMissing)}>{`Add a pick for ${whoLabel(firstMissing.who)}`}</button>
            <span className="muted small">{`${roster.length - have} still missing`}</span></div>) : null}
        {err ? <p className="rules rules--warn">{err}</p> : null}
        {!rows ? <p className="muted">Loading picks…</p> : (
            <ul className="cpick">
              {list.map((p) => (
                <li key={p.who} className={'cpick__row' + (form && form.who === p.who ? ' is-open' : '')}>
                  <div className="cpick__line">
                    <span className="cpick__who">{whoLabel(p.who)}</span>
                    <span className="cpick__pick">
                      {p.label ? <b>{p.label}</b> : <span className="muted">No pick</span>}
                      {p.label ? <span className="muted small">{[when(p.at), sourceWords(p.source)].filter(Boolean).join(' · ')}</span> : null}
                    </span>
                    {!frozen && !(form && form.who === p.who) ? (
                      <button className="btn btn--secondary btn--sm" type="button" onClick={() => edit(p)} disabled={busy}
                        aria-label={`${p.label ? 'Change' : 'Add'} pick for ${p.who}`}>{p.label ? 'Change' : 'Add'}</button>) : null}
                  </div>
                  {form && form.who === p.who ? (
                    <PickForm form={form} games={games} busy={busy} onChange={setForm} onSave={save} onCancel={() => setForm(null)}
                      nextName={(() => { const n = nextMissing(p.who, rows || []); return n ? whoLabel(n.who) : ''; })()} />) : null}
                </li>
              ))}
            </ul>
        )}
      </div>
    </section>
  );
}
