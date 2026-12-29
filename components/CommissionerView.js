'use client';
import { useEffect, useRef, useState } from 'react';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { ident } from '../lib/ident.mjs';
import { uniq } from '../lib/format.mjs';
import { isParlayWeek, LAST_PARLAY_WEEK, SEASON_OVER_TEXT } from '../lib/parlay-season.mjs';
import { blankLeg, newWeek, nextUnusedWeek, openPickWeek, STAT_OPTS } from '../lib/pick-form.mjs';
import { SEASON, toast } from '../lib/clients.mjs';
import { matchSlip, parseSlip, slipEvidence } from '../lib/import/slip.mjs';
import { whoLabel } from '../lib/ident.mjs';
import { recapFacts } from '../lib/recap-facts.mjs';
import { mergeSettings, mergeNicknames, changedNicknames, NICK_MAX } from '../lib/league-config.mjs';
import { withoutMergedPayments } from '../lib/payments.mjs';
import { weekToRows } from '../lib/week-rows.mjs';
import { applyProof, attachSlip, proofStatus, slipPhotoUrl, SLIP_MAX_BYTES } from '../lib/slip-proof.mjs';
import CommishPicks from './CommishPicks';
import { DiscrepancyCard } from './Dashboard';
import { cachedHistory, loadHistory } from '../lib/history.mjs';
import { reconcile } from '../lib/reconcile.mjs';

const clone = (o) => JSON.parse(JSON.stringify(o));

/** Uncontrolled text/number input bound to obj[key] (edits mutate the draft, like the legacy form). */
function Bound({ obj, k, num, placeholder, style, upper, onChange }) {
  return (
    <input type={num ? 'number' : 'text'} step={num ? 'any' : undefined} placeholder={placeholder} style={style}
      defaultValue={obj[k] == null ? '' : obj[k]}
      onInput={(e) => {
        const v = e.target.value;
        obj[k] = num ? (v === '' ? '' : Number(v)) : upper ? v.toUpperCase() : v;
        if (onChange) onChange();
      }} />
  );
}

function BoundSelect({ obj, k, options, onChange }) {
  return (
    <select defaultValue={obj[k] == null ? '' : String(obj[k])} onChange={(e) => { obj[k] = e.target.value; if (onChange) onChange(); }}>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}

function Unlock({ store }) {
  const [pass, setPass] = useState('');
  const unlock = async () => {
    try {
      const ok = await store.sb.rpc('holm_parlay_check_pass', { p_pass: pass });
      if (!ok) { toast('Wrong passphrase'); return; }
      store.state.admin.pass = pass;
      try { sessionStorage.setItem('hp_pass', pass); } catch (e) { /* ignore */ }
      store.emit();
    } catch (e) { toast('Could not check: ' + e.message); }
  };
  return (
    <section className="card"><div className="card__body form">
      <div className="field"><label htmlFor="pass">Commissioner passphrase</label><input id="pass" type="password" autoComplete="current-password" placeholder="Passphrase" value={pass} onChange={(e) => setPass(e.target.value)} /></div>
      <div><button className="btn btn--primary" type="button" onClick={unlock}>Unlock</button></div>
    </div></section>
  );
}

function LegEditor({ leg, idx, roster, onRemove, onLayout }) {
  const typeSpecific = [];
  if (leg.type === 'ml' || leg.type === 'spread') typeSpecific.push(<label key="team" className="field"><span className="field__label">Team (abbr)</span><Bound obj={leg} k="team" placeholder="CHI" /></label>);
  if (leg.type === 'spread') typeSpecific.push(<label key="line" className="field"><span className="field__label">Line (e.g. -3.5)</span><Bound obj={leg} k="line" num placeholder="-3.5" /></label>);
  if (leg.type === 'total') {
    typeSpecific.push(<label key="side" className="field"><span className="field__label">Side</span><BoundSelect obj={leg} k="side" options={[['over', 'Over'], ['under', 'Under']]} /></label>);
    typeSpecific.push(<label key="line" className="field"><span className="field__label">Total line</span><Bound obj={leg} k="line" num placeholder="50.5" /></label>);
  }
  if (leg.type === 'player') {
    typeSpecific.push(<label key="player" className="field"><span className="field__label">Player (as ESPN lists it)</span><Bound obj={leg} k="player" placeholder="Jordan Love" /></label>);
    typeSpecific.push(<label key="stat" className="field"><span className="field__label">Stat</span><BoundSelect obj={leg} k="stat" options={STAT_OPTS} /></label>);
    typeSpecific.push(<label key="side" className="field"><span className="field__label">Side</span><BoundSelect obj={leg} k="side" options={[['over', 'Over'], ['under', 'Under']]} /></label>);
    typeSpecific.push(<label key="line" className="field"><span className="field__label">Line (282+ = 281.5)</span><Bound obj={leg} k="line" num placeholder="281.5" /></label>);
  }
  const setGame = (i, v) => { const g = (leg.game || ['', '']).slice(); g[i] = v.toUpperCase(); leg.game = [g[0] || '', g[1] || '']; };
  return (
    <div className="legedit">
      <div className="row">
        <label className="field"><span className="field__label">{`Leg ${idx + 1} · manager`}</span><BoundSelect obj={leg} k="who" options={[['', '—']].concat(roster.map((r) => [r, r]))} /></label>
        <label className="field"><span className="field__label">Label shown</span><Bound obj={leg} k="label" placeholder="Bears ML" /></label>
        <label className="field"><span className="field__label">Type</span><BoundSelect obj={leg} k="type" options={[['ml', 'Moneyline'], ['spread', 'Spread'], ['total', 'Total'], ['player', 'Player prop']]} onChange={onLayout} /></label>
        <div className="field" role="group" aria-label="Game"><span className="field__label">Game</span>
          <div className="inline">
            <input type="text" aria-label="Away team" placeholder="Away (NE)" style={{ width: 90 }} defaultValue={(leg.game || [])[0] || ''} onInput={(e) => setGame(0, e.target.value)} />
            <span className="muted">at</span>
            <input type="text" aria-label="Home team" placeholder="Home (CHI)" style={{ width: 90 }} defaultValue={(leg.game || [])[1] || ''} onInput={(e) => setGame(1, e.target.value)} />
          </div>
        </div>
      </div>
      <div className="row">{typeSpecific}</div>
      <div className="row">
        <label className="field"><span className="field__label">Odds (blank if in SGP)</span><Bound obj={leg} k="odds" num placeholder="-110" /></label>
        <label className="field"><span className="field__label">SGP group id (e.g. sgp1)</span><Bound obj={leg} k="group" placeholder="" onChange={onLayout} /></label>
        <label className="field"><span className="field__label">Grade override</span><BoundSelect obj={leg} k="override" options={[['', 'Auto grade'], ['won', 'Force WON'], ['lost', 'Force LOST'], ['push', 'Force PUSH'], ['void', 'Force VOID']]} /></label>
        <div className="field"><span className="field__label" aria-hidden="true">&nbsp;</span><button className="btn btn--ghost btn--sm" type="button" onClick={onRemove}>Remove leg</button></div>
      </div>
    </div>
  );
}

/** Commissioner nicknames. Saved in league settings; they show everywhere (tables, chips, the Owner
 *  card) and win over Claude's. Nothing rotates them: they change only when saved here. */
function NicknameEditor({ store }) {
  const { state } = store;
  const saved = state.config.nicknames || {};
  const people = ident.people.filter((p) => p && p.name);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const d = draft || Object.fromEntries(people.map((p) => [p.name, saved[p.name] || '']));
  const changed = changedNicknames(saved, d);
  const n = Object.keys(changed).length;
  const save = async () => {
    if (!n) { toast('No nickname changes'); return; }
    setBusy(true);
    try {
      const fresh = await store.sb.config();
      await store.sb.rpc('holm_settings_save', { p_pass: state.admin.pass, p_season: SEASON, p_data: mergeNicknames(fresh, changed) });
      await store.loadData();
      const after = (store.state.config.nicknames) || {};
      const missed = Object.entries(changed).filter(([k, v]) => (after[k] || '') !== v);
      toast(missed.length ? `Saved, but ${missed.length} did not stick. Try again.` : `${n} nickname${n === 1 ? '' : 's'} saved`);
      setDraft(null); store.emit();
    } catch (e) { toast('Save failed: ' + e.message); }
    setBusy(false);
  };
  return (
    <section className="card">
      <div className="card__head"><h2>Nicknames</h2><span className="sub">Yours stay put until you change them here. They beat Claude’s.</span></div>
      <div className="card__body form">
        <ul className="nicks">
          {people.map((p) => (
            <li key={p.id || p.name}>
              <label htmlFor={'nick-' + (p.id || p.name)} className="nicks__who">{p.name}</label>
              <input id={'nick-' + (p.id || p.name)} type="text" maxLength={NICK_MAX} value={d[p.name] || ''}
                placeholder={p.title || p.nick || ''} aria-label={`Nickname for ${p.name}`}
                onChange={(e) => setDraft(Object.assign({}, d, { [p.name]: e.target.value }))} />
              {saved[p.name] ? <span className="muted small">saved</span> : <span className="muted small">{p.title ? 'Claude’s for now' : 'none'}</span>}
            </li>
          ))}
        </ul>
        <div className="inline">
          <button className="btn btn--primary btn--sm" type="button" onClick={save} disabled={busy || !n}>{busy ? 'Saving…' : n ? `Save ${n} change${n === 1 ? '' : 's'}` : 'Saved'}</button>
          {n ? <button className="btn btn--ghost btn--sm" type="button" onClick={() => setDraft(null)}>Undo edits</button> : null}
        </div>
        <p className="muted small">Clear a box and save to go back to Claude’s nickname. Claude only writes new ones when you ask for a refresh.</p>
      </div>
    </section>
  );
}

/** Lines naming a manager -> full names; anything else comes back in `bad`. */
function managersIn(lines) {
  const names = [];
  const bad = [];
  for (const raw of lines) {
    const t = String(raw || '').trim();
    if (!t) continue;
    const p = ident.person(t);
    if (p) names.push(p.name); else bad.push(t);
  }
  return { names: uniq(names), bad };
}

function LeagueSettings({ store }) {
  const { state } = store;
  const cfgRef = useRef(null);
  if (!cfgRef.current) {
    cfgRef.current = clone(state.config);
    cfgRef.current.abstainText = (cfgRef.current.abstain || []).join(', ');
    cfgRef.current.rosterText = (cfgRef.current.roster || ident.parlayRoster()).join('\n');
    cfgRef.current.edited = {};
  }
  const cfg = cfgRef.current;
  const problems = (state.config.rosterProblems || []).concat(state.config.abstainProblems || []);
  const save = async () => {
    try {
      // Only the fields edited here are sent; the row is re-read and every other key kept (mergeSettings).
      const out = { leagueName: cfg.leagueName, chat: cfg.chat };
      const bad = [];
      if (cfg.edited.roster) {
        const r = managersIn(cfg.rosterText.split('\n'));
        bad.push(...r.bad);
        out.roster = r.names;
      }
      if (cfg.edited.abstain) {
        const a = managersIn(cfg.abstainText.split(','));
        bad.push(...a.bad);
        out.abstain = a.names;
      }
      if (bad.length) { toast(`Not a manager: ${bad.join(', ')}. Use full names; nicknames go in the Nicknames card.`); return; }
      const fresh = await store.sb.config();
      await store.sb.rpc('holm_settings_save', { p_pass: state.admin.pass, p_season: SEASON, p_data: mergeSettings(fresh, out) });
      toast('Settings saved'); await store.loadData(); cfgRef.current = null; store.emit();
    } catch (e) { toast('Save failed: ' + e.message); }
  };
  return (
    <section className="card">
      <div className="card__head"><h2>League settings</h2></div>
      <div className="card__body form">
        {problems.length ? (
          <p className="rules rules--warn">{`Saved settings have lines that are not a manager, so the site ignores them: ${problems.join(' · ')}. Edit the roster below to clear them, and put nicknames in the Nicknames card.`}</p>
        ) : null}
        <div className="row">
          <label className="field"><span className="field__label">League name</span><Bound obj={cfg} k="leagueName" /></label>
          <label className="field"><span className="field__label">Chat link</span><Bound obj={cfg} k="chat" placeholder="https://chat.whatsapp.com/…" /></label>
          <label className="field"><span className="field__label">Abstains (comma separated)</span><Bound obj={cfg} k="abstainText" onChange={() => { cfg.edited.abstain = true; }} /></label>
        </div>
        <label className="field"><span className="field__label">Roster, one per line (full names; Hoss, Jarn and other nicknames still map)</span>
          <textarea defaultValue={cfg.rosterText} onInput={(e) => { cfg.rosterText = e.target.value; cfg.edited.roster = true; }} />
        </label>
        <div><button className="btn btn--primary" type="button" onClick={save}>Save settings</button></div>
      </div>
    </section>
  );
}

function WeekEditor({ store }) {
  const { state } = store;
  const [, setLayout] = useState(0);
  const relayout = () => setLayout((n) => n + 1);
  const defaultNew = nextUnusedWeek(state.weeks, state.nfl);
  const fillAutoPayer = (ticket) => {
    const lp = store.lastPlaceFor(Number(ticket.week) - 1);
    if (lp && lp.who && !ticket.payer) {
      ticket.payer = lp.who;
      ticket.payerNote = store.weekPayerNote({ week: ticket.week, payer: '', payerNote: '' });
    }
    return ticket;
  };
  // Open on the current week (the one taking picks), not the last saved one. If it has no ticket yet,
  // start a new one for it.
  const current = openPickWeek(state.weeks, state.nfl) || LAST_PARLAY_WEEK;
  if (!state.admin.editing) {
    const saved = state.weeks.find((w) => w.week === current);
    state.admin.editing = saved ? clone(saved) : fillAutoPayer(newWeek(current));
    // restore overrides into legs for editing
    const w = state.admin.editing;
    for (const l of w.legs || []) if (w.overrides && w.overrides[l.id] && !l.override) l.override = w.overrides[l.id];
  }
  const wk = state.admin.editing;
  const formKey = String(wk.week) + ':' + (wk.__rev || 0);
  const isSaved = !!state.weeks.find((w) => w.week === wk.week);
  const pickWeek = (v) => {
    const next = v === 'new' ? fillAutoPayer(newWeek(state.weeks.some((w) => w.week === current) ? defaultNew : current)) : clone(state.weeks.find((w) => w.week === Number(v)));
    for (const l of next.legs || []) if (next.overrides && next.overrides[l.id] && !l.override) l.override = next.overrides[l.id];
    state.admin.editing = next;
    store.emit();
  };
  const roster = ident.parlayRoster();
  const payers = store.payerRoster();
  const lp = store.lastPlaceFor(Number(wk.week) - 1);
  const payerHint = lp && lp.who
    ? `ESPN last place Week ${lp.week}: ${ident.nick(lp.who)}${lp.points != null ? ' · ' + Number(lp.points).toFixed(1) + ' PF' : ''}. Heller still pays if he finished last.`
    : (state.lastPlace && state.lastPlace.unauthorized
      ? 'Private ESPN league — add ESPN_S2 and ESPN_SWID on Vercel to auto-fill last place.'
      : 'Payer is last place the week before. Auto-fills from ESPN when the league is readable.');
  const groups = wk.groups || (wk.groups = {});
  const legs = wk.legs || (wk.legs = []);
  const ids = Array.from(new Set(legs.map((l) => l.group).filter(Boolean)));
  for (const id of ids) groups[id] = groups[id] || { label: '', odds: '' };
  for (const k of Object.keys(groups)) if (!ids.includes(k)) delete groups[k];

  const save = async (lock) => {
    if (!isParlayWeek(wk.week)) { toast(SEASON_OVER_TEXT); return; }
    try {
      const payload = clone(wk);
      delete payload.__rev;
      payload.payer = ident.canonical(payload.payer);
      payload.placedBy = ident.canonical(payload.placedBy);
      // Payments shown on the week come from holm_payments; saving them into the week would double them.
      if (Array.isArray(payload.contributions)) payload.contributions = withoutMergedPayments(payload.contributions);
      delete payload.source;
      payload.overrides = {};
      for (const l of payload.legs || []) {
        l.who = ident.canonical(l.who);
        if (l.override) payload.overrides[l.id] = l.override;
        delete l.override;
      }
      if (lock) {
        const g = await store.grade(payload, { force: true });
        if (!['cashed', 'busted'].includes(g.summary.state) && !confirm('Not every leg is final. Lock anyway?')) return;
        payload.locked = { at: new Date().toISOString(), results: {} };
        for (const r of g.graded) payload.locked.results[r.leg.id] = { state: r.state, detail: r.detail, current: r.current, gameDate: r.gameDate };
      } else {
        delete payload.locked;
      }
      const week = Number(payload.week);
      delete payload.week;
      // Weeks live in holm_tickets + holm_legs (the old weeks table is frozen for weeks above 0).
      const rows = weekToRows(SEASON, Object.assign({}, payload, { week }));
      await store.sb.rpc('holm_week_put_commish', { p_pass: state.admin.pass, p_season: SEASON, p_week: week, p_ticket: rows.ticket, p_legs: rows.legs });
      toast(lock ? `Week ${week} locked` : `Week ${week} saved`);
      state.admin.editing = null; state.selectedWeek = week;
      await store.loadData(); await store.refreshScores(true); store.emit();
    } catch (e) { toast('Save failed: ' + e.message); }
  };
  const remove = async () => {
    if (!confirm(`Delete Week ${wk.week}?`)) return;
    try {
      await store.sb.rpc('holm_week_delete_commish', { p_pass: state.admin.pass, p_season: SEASON, p_week: Number(wk.week) });
      state.admin.editing = null; await store.loadData(); store.emit();
    } catch (e) { toast(e.message); }
  };
  const useEspnPayer = () => {
    wk.payer = lp.who;
    wk.payerNote = store.weekPayerNote({ week: wk.week, payer: '', payerNote: '' });
    wk.__rev = (wk.__rev || 0) + 1;
    store.emit();
  };

  return (
    <>
    <section className="card">
      <div className="card__head"><h2>Week ticket</h2><span className="sub">Stake, odds, payer and every leg. Save week when done.</span></div>
      <div className="card__body form" key={formKey}>
        <div className="row">
          <label className="field"><span className="field__label">Week</span>
            <select value={isSaved ? String(wk.week) : 'new'} onChange={(e) => pickWeek(e.target.value)}>
              {state.weeks.slice().sort((a, b) => b.week - a.week).map((w) => <option key={w.week} value={String(w.week)}>{'Week ' + w.week + (w.week === current ? ' (current)' : '')}</option>)}
              {isSaved && !defaultNew ? null : <option value="new">{isSaved ? '+ New week' : `Week ${wk.week} (new)`}</option>}
            </select>
          </label>
          <label className="field"><span className="field__label">Week number</span><Bound obj={wk} k="week" num /></label>
          <label className="field"><span className="field__label">Payer (last place prior week)</span><BoundSelect obj={wk} k="payer" options={[''].concat(payers).map((o) => [o, o])} /></label>
          <label className="field"><span className="field__label">Placed by</span><BoundSelect obj={wk} k="placedBy" options={[''].concat(roster).map((o) => [o, o])} /></label>
        </div>
        <p className="muted" style={{ margin: 0 }}>{payerHint}</p>
        {lp && lp.who ? <div className="inline"><button className="btn btn--ghost btn--sm" type="button" onClick={useEspnPayer}>Use ESPN last place</button></div> : null}
        <div className="row">
          <label className="field"><span className="field__label">Stake $</span><Bound obj={wk} k="stake" num /></label>
          <label className="field"><span className="field__label">Parlay odds (e.g. 22840)</span><Bound obj={wk} k="odds" num /></label>
          <label className="field"><span className="field__label">To pay $</span><Bound obj={wk} k="toPay" num /></label>
          <label className="field"><span className="field__label">Book</span><Bound obj={wk} k="book" /></label>
        </div>
        <label className="field"><span className="field__label">Note (shown under the legs)</span><Bound obj={wk} k="note" /></label>
      </div>
      <div className="card__head"><h2>Legs</h2><button className="btn btn--secondary btn--sm" type="button" onClick={() => { legs.push(blankLeg()); relayout(); }}>Add leg</button></div>
      <div key={formKey + ':legs'}>
        {legs.map((leg, idx) => (
          <LegEditor key={leg.id || idx} leg={leg} idx={idx} roster={roster} onLayout={relayout} onRemove={() => { legs.splice(idx, 1); relayout(); }} />))}
        {ids.map((id) => (
          <div key={'sgp-' + id} className="legedit"><div className="row">
            <label className="field"><span className="field__label">{`SGP ${id} · label`}</span><Bound obj={groups[id]} k="label" placeholder="3 pick SGP" /></label>
            <label className="field"><span className="field__label">SGP odds</span><Bound obj={groups[id]} k="odds" num placeholder="525" /></label>
          </div></div>))}
      </div>
      <div className="card__body inline">
        <button className="btn btn--primary" type="button" onClick={() => save(false)}>Save week</button>
        <button className="btn btn--secondary" type="button" onClick={() => save(true)}>Lock results</button>
        {wk.locked ? <span className="muted">{'Locked ' + new Date(wk.locked.at).toLocaleDateString()}</span> : <span className="muted">Lock once every leg is final so standings stop hitting ESPN for this week.</span>}
      </div>
      {isSaved ? <div className="card__body dangerrow"><button className="btn btn--danger btn--sm" type="button" onClick={remove}>{`Delete week ${wk.week}`}</button></div> : null}
    </section>
    <SlipProof key={'proof-' + wk.week} store={store} wk={wk} />
    <SlipImport key={'slip-' + wk.week} store={store} wk={wk} />
    </>
  );
}

/** Shrink a phone photo to at most 1600px on the long side and re-encode it as JPEG, so it fits the
 *  upload limit and loads fast on the Week page. Falls back to the original file if the browser can't
 *  draw it (an image type it can't decode). */
async function shrinkPhoto(file) {
  const asIs = async () => ({ contentType: file.type, data: await new Promise((ok, no) => {
    const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(file);
  }) });
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return { contentType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82) };
  } catch (e) { return asIs(); }
}

/** Proof the ticket was placed: upload a slip photo, mark it placed without one, or mark the week as
 *  never placed. Changes the draft only; Save week records it. */
function SlipProof({ store, wk }) {
  const { state } = store;
  const [, setN] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const st = proofStatus(wk);
  const bump = (msg) => { wk.__rev = (wk.__rev || 0) + 1; setN((n) => n + 1); store.emit(); if (msg) toast(msg); };
  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const img = await shrinkPhoto(file);
      if (Math.floor(img.data.length * 0.75) > SLIP_MAX_BYTES) throw new Error('Photo is too large even after shrinking');
      const r = await fetch('/api/slip', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pass: state.admin.pass, week: Number(wk.week), contentType: img.contentType, data: img.data }) });
      const out = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(out.error || 'Upload failed (' + r.status + ')');
      attachSlip(wk, out, note);
      bump('Slip photo attached. Save week to keep it.');
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const mark = (status) => { applyProof(wk, status, note); bump(status === 'missed' ? 'Marked not placed. Save week to keep it.' : status === 'placed' ? 'Marked placed. Save week to keep it.' : 'Cleared. Save week to keep it.'); };
  const statusText = st === 'missed' ? 'Not placed (never submitted)' : st === 'placed' ? (wk.slip && wk.slip.url ? 'Placed, slip photo on file' : 'Placed, no slip photo') : 'Not marked placed yet';
  return (
    <section className="card">
      <div className="card__head"><h2>Placed proof</h2><span className="sub">{`Week ${wk.week || '?'} · ${statusText}`}</span></div>
      <div className="card__body form">
        <p className="muted">Upload a photo or screenshot of the placed slip. It shows on the week for everyone and marks the ticket placed. No slip? Mark it placed anyway, or mark a week that was never submitted. Then Save week.</p>
        {wk.slip && wk.slip.url ? (
          <a className="slipthumb" href={slipPhotoUrl(wk.slip)} target="_blank" rel="noreferrer"><img src={slipPhotoUrl(wk.slip)} alt={`Week ${wk.week} bet slip`} /></a>) : null}
        <div className="field"><label htmlFor="proof-note">Note (optional, e.g. who placed it)</label><input id="proof-note" type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Placed by Chas on DraftKings" /></div>
        <div className="inline">
          <label className={'btn btn--secondary' + (busy ? ' is-busy' : '')} aria-disabled={busy || !wk.week ? 'true' : undefined}>
            {busy ? 'Uploading…' : wk.slip && wk.slip.url ? 'Replace slip photo' : 'Upload slip photo'}
            <input type="file" accept="image/*" hidden disabled={busy || !wk.week} onChange={(e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; upload(f); }} />
          </label>
          {st !== 'placed' ? <button className="btn btn--secondary" type="button" onClick={() => mark('placed')}>Mark placed, no slip</button> : null}
          {st !== 'missed' ? <button className="btn btn--ghost" type="button" onClick={() => mark('missed')}>Mark not placed</button> : null}
          {st !== 'open' ? <button className="btn btn--ghost" type="button" onClick={() => mark('open')}>Clear</button> : null}
        </div>
      </div>
    </section>
  );
}

/** Paste a sportsbook slip, match it leg-by-leg to the week's picks, and (only if every leg matches)
 *  attach it as placement evidence. Unmatched legs are listed; nothing is guessed or graded. */
function SlipImport({ store, wk }) {
  const [text, setText] = useState('');
  const [result, setResult] = useState(null);
  const run = () => {
    const slip = parseSlip(text);
    const picks = (wk.legs || []).filter((l) => l.type !== 'tbd').map((l) => ({ who: l.who, leg: l }));
    setResult({ slip, match: matchSlip(slip, picks) });
  };
  const evidence = result ? slipEvidence(result.match, new Date().toISOString()) : null;
  const apply = () => {
    if (!evidence) return;
    wk.ticket = { state: 'placed', evidence: evidence.evidence };
    if (evidence.odds != null) wk.odds = evidence.odds;
    if (evidence.toPay != null) wk.toPay = evidence.toPay;
    if (evidence.book) wk.book = evidence.book;
    wk.__rev = (wk.__rev || 0) + 1;
    toast('Slip attached to the draft. Save week to keep it.');
    store.emit();
  };
  const m = result && result.match;
  return (
    <section className="card">
      <div className="card__head"><h2>Sportsbook slip</h2><span className="sub">{`Match a slip to Week ${wk.week}'s picks`}</span></div>
      <div className="card__body form">
        <p className="muted">Paste the slip text (one leg per line, plus the wager, odds and to-pay lines) or slip JSON with a legs array. A slip only counts as placement evidence when every leg matches a pick and every pick is on the slip.</p>
        <div className="field"><label htmlFor="slip-text">Slip</label><textarea id="slip-text" value={text} onChange={(e) => setText(e.target.value)} placeholder={'DraftKings\n11 Pick Parlay +22840\nDenver Broncos ML -238\nUnder 39.5 MIA/NYJ -112\n…\nWager $10.00\nTo Pay $2,294.04'} /></div>
        <div className="inline"><button className="btn btn--secondary" type="button" onClick={run}>Match slip</button></div>
        {m ? (
          <>
            <p className={'rules ' + (m.complete ? 'rules--info' : 'rules--warn')}>
              {m.complete
                ? `All ${m.matched.length} legs matched.` + (m.ticket.odds != null ? ` Odds ${m.ticket.odds}.` : '') + (m.ticket.toPay != null ? ` To pay $${m.ticket.toPay} (hypothetical until a payout is recorded).` : '')
                : `${m.matched.length} matched · ${m.unmatchedSlip.length} slip legs unmatched · ${m.unmatchedPicks.length} picks not on the slip. Not used as evidence.`}
            </p>
            {result.slip.errors.map((e, i) => <p key={i} className="rules rules--error">{e.reason}</p>)}
            <div className="tablewrap"><table>
              <thead><tr><th>Slip line</th><th>Pick</th><th>Status</th></tr></thead>
              <tbody>
                {m.matched.map((x, i) => <tr key={'m' + i}><td>{x.slipLeg.text}</td><td>{`${whoLabel(x.pick.who)}: ${x.pick.leg.label}`}</td><td className="pos">{'Matched (' + x.why.join(', ') + ')'}</td></tr>)}
                {m.unmatchedSlip.map((x, i) => <tr key={'s' + i}><td>{x.slipLeg.text}</td><td>–</td><td className="neg">{x.reason}</td></tr>)}
                {m.unmatchedPicks.map((x, i) => <tr key={'p' + i}><td>–</td><td>{`${whoLabel(x.pick.who)}: ${x.pick.leg.label}`}</td><td className="neg">{x.reason}</td></tr>)}
              </tbody>
            </table></div>
            {evidence ? <div className="inline"><button className="btn btn--primary" type="button" onClick={apply}>Attach slip to the draft</button></div> : null}
          </>) : null}
      </div>
    </section>
  );
}

const SECTIONS = [
  { id: 'picks', label: 'Picks', hint: 'Add or change anyone’s pick' },
  { id: 'ticket', label: 'Ticket', hint: 'Legs, odds, slip and grades' },
  { id: 'league', label: 'League', hint: 'Nicknames, recap, settings' },
];

/** Three sections instead of one long page: Picks (most used), Ticket, League. The choice is kept
 *  for the visit so a save that reloads the page lands back where the commissioner was. */
function useSection() {
  const read = () => { try { return sessionStorage.getItem('hp_commish_tab') || 'picks'; } catch (e) { return 'picks'; } };
  const [tab, setTab] = useState(read);
  const choose = (id) => { setTab(id); try { sessionStorage.setItem('hp_commish_tab', id); } catch (e) { /* ignore */ } };
  return [SECTIONS.some((x) => x.id === tab) ? tab : 'picks', choose];
}

export default function CommissionerView() {
  const store = useLeague();
  const { state } = store;
  const [tab, choose] = useSection();
  const lockAdmin = () => {
    state.admin.pass = '';
    try { sessionStorage.removeItem('hp_pass'); } catch (e) { /* ignore */ }
    state.admin.editing = null;
    store.emit();
  };
  const current = SECTIONS.find((x) => x.id === tab);
  return (
    <Page title="Commissioner" sub="Fix anyone’s pick, enter the ticket, lock a settled week.">
      {!state.admin.pass ? <Unlock store={store} /> : (
        <>
          <div className="commish__bar">
            <div className="tabs" role="tablist" aria-label="Commissioner sections">
              {SECTIONS.map((x) => (
                <button key={x.id} type="button" className="tab" role="tab" id={'ctab-' + x.id} aria-controls={'cpanel-' + x.id}
                  aria-selected={tab === x.id} onClick={() => choose(x.id)}>{x.label}</button>))}
            </div>
            <button className="btn btn--ghost btn--sm" type="button" onClick={lockAdmin}>Lock admin</button>
          </div>
          <p className="muted small commish__hint">{current.hint}</p>
          <div role="tabpanel" id={'cpanel-' + tab} aria-labelledby={'ctab-' + tab} className="commish__panel">
            {tab === 'picks' ? <CommishPicks store={store} onTicket={() => choose('ticket')} /> : null}
            {tab === 'ticket' ? <><WeekEditor store={store} /><DataChecks weeks={state.weeks} /></> : null}
            {tab === 'league' ? <><NicknameEditor store={store} /><ClaudeRecap store={store} /><LeagueSettings store={store} /></> : null}
          </div>
        </>)}
    </Page>
  );
}

/** Where the league database and the old history file disagree. Renders nothing when they match. */
function DataChecks({ weeks }) {
  const [history, setHistory] = useState(cachedHistory());
  useEffect(() => { let live = true; loadHistory().then((h) => { if (live) setHistory(h); }); return () => { live = false; }; }, []);
  return history ? <DiscrepancyCard result={reconcile({ weeks }, history)} /> : null;
}

/** Claude recap: draft a weekly recap and fresh nicknames from recorded results. Nothing is posted;
 *  the commissioner edits the text, shares it by hand, and approves any nickname before it saves. */
function ClaudeRecap({ store }) {
  const { state } = store;
  const settled = state.weeks.filter((w) => (w.legs || []).length).map((w) => w.week).sort((a, b) => b - a);
  const [week, setWeek] = useState(settled[0] || 0);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [nicks, setNicks] = useState([]);
  const [err, setErr] = useState('');
  const generate = async () => {
    setBusy(true); setErr('');
    try {
      const facts = recapFacts(state.weeks, state.graded, Number(week), (n) => whoLabel(n));
      const r = await fetch('/api/recap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pass: state.admin.pass, facts }) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || 'Recap failed'); if (facts) setDraft(facts.templateRecap); return; }
      setDraft(d.recap || '');
      setNicks((d.nicknames || []).map((n) => Object.assign({ ok: false }, n, { who: ident.canonical(n.who) })));
    } catch (e) { setErr('Recap failed: ' + e.message); } finally { setBusy(false); }
  };
  const share = () => window.open('https://wa.me/?text=' + encodeURIComponent(draft), '_blank');
  const copy = async () => { try { await navigator.clipboard.writeText(draft); toast('Recap copied'); } catch (e) { toast('Copy failed'); } };
  const saveNicks = async () => {
    const picked = nicks.filter((n) => n.ok && n.nick.trim());
    if (!picked.length) { toast('Tick the nicknames to keep'); return; }
    try {
      const edits = {};
      for (const n of picked) edits[n.who] = n.nick.trim();
      const fresh = await store.sb.config();
      await store.sb.rpc('holm_settings_save', { p_pass: state.admin.pass, p_season: SEASON, p_data: mergeNicknames(fresh, edits) });
      toast(`${picked.length} nickname${picked.length === 1 ? '' : 's'} saved`); await store.loadData(); store.emit();
    } catch (e) { toast('Save failed: ' + e.message); }
  };
  return (
    <section className="card">
      <div className="card__head"><h2>Claude recap</h2><span className="sub">Draft from recorded results · you review before anything is shared</span></div>
      <div className="card__body form">
        <div className="inline">
          <select aria-label="Week" value={week} onChange={(e) => setWeek(Number(e.target.value))}>{settled.map((n) => <option key={n} value={n}>{'Week ' + n}</option>)}</select>
          <button className="btn btn--secondary" type="button" onClick={generate} disabled={busy || !week}>{busy ? 'Writing…' : 'Write recap'}</button>
        </div>
        {err ? <p className="rules rules--warn">{err + (draft ? ' Showing the built-in recap instead.' : '')}</p> : null}
        {draft ? <>
          <textarea rows={7} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Recap draft" />
          <div className="inline">
            <button className="btn btn--secondary btn--sm" type="button" onClick={share}>Share to WhatsApp</button>
            <button className="btn btn--ghost btn--sm" type="button" onClick={copy}>Copy</button>
          </div>
        </> : null}
        {nicks.length ? <>
          <h3 className="label">Nickname ideas</h3>
          <ul className="nicks">
            {nicks.map((n, i) => (
              <li key={n.who + i}>
                <label><input type="checkbox" checked={n.ok} onChange={(e) => setNicks(nicks.map((x, j) => (j === i ? Object.assign({}, x, { ok: e.target.checked }) : x)))} /> {whoLabel(n.who)} →</label>
                <input value={n.nick} maxLength={NICK_MAX} aria-label={`New nickname for ${n.who}`} onChange={(e) => setNicks(nicks.map((x, j) => (j === i ? Object.assign({}, x, { nick: e.target.value }) : x)))} />
                <span className="muted small">{n.why}</span>
              </li>
            ))}
          </ul>
          <div><button className="btn btn--secondary btn--sm" type="button" onClick={saveNicks}>Save ticked nicknames</button></div>
        </> : null}
      </div>
    </section>
  );
}

