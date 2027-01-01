'use client';
import Link from 'next/link';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import RulesCard from './RulesCard';
import { ident, whoLabel } from '../lib/ident.mjs';
import { assembleTicket, slipText, validatePick } from '../lib/ticket.mjs';
import { formToLeg, openPickWeek, placedTicketPicks, STAT_OPTS } from '../lib/pick-form.mjs';
import { LAST_PARLAY_WEEK, SEASON_OVER_TEXT } from '../lib/parlay-season.mjs';
import { PICK_API, toast } from '../lib/clients.mjs';
import { rule } from '../lib/rules.mjs';
import LineBoard from './LineBoard';
import SaveButton, { useSave } from './SaveButton';
import ShortTable from './ShortTable';
import { Lead, Section } from './Look';
import { gradingPending } from '../lib/load-status.mjs';
import { weeklyLegs } from '../lib/stats.mjs';
import { MyPick, PendingPick } from './MyPick';
import { clearPending, readPending } from '../lib/pick-share.mjs';
import NudgeButton from './NudgeButton';
import { missingPickers } from '../lib/nudge.mjs';

const POLICY_TEXT = {
  flag: 'Conflicting picks are flagged and nothing is overwritten (the commissioner has not set a rule).',
  'keep-saved': 'Saved picks are kept; conflicting imports are reported.',
  latest: 'The newest message replaces a saved pick.',
  slip: 'League rule: the pick on the placed sportsbook ticket wins. Until then, conflicting picks are flagged and nothing is overwritten.',
};

/** Result of a WhatsApp import: what was saved, skipped as duplicate, flagged as conflict, or unreadable. */
export function ImportReport({ report }) {
  if (!report) return null;
  if (report.error) return <p className="rules rules--error">{report.error}</p>;
  const rows = (list, cls) => list.map((x, i) => (
    <tr key={i}><td className="num">{x.line || '–'}</td><td>{x.who || '–'}</td><td>{x.label || x.text || ''}</td><td className={cls}>{x.reason || ''}</td></tr>));
  const saved = report.saved || [], dup = report.duplicates || [], conf = report.conflicts || [], errs = report.errors || [], failed = report.failed || [], late = report.warnings || [];
  return (
    <div className="import-report">
      <p className="muted">{`Saved ${saved.length} · duplicates ${dup.length} · conflicts ${conf.length} · could not read ${errs.length} · chat lines skipped ${report.skipped || 0}. ` + (POLICY_TEXT[report.policy] || '')}</p>
      {saved.length ? <p className="rules rules--info">{'Saved: ' + saved.map((x) => `${x.who} (${x.label}${x.source && x.source.lineNo ? ', line ' + x.source.lineNo : ''})`).join('; ') + '. Saved picks are not a placed bet.'}</p> : null}
      {late.length ? <p className="rules rules--warn">{'Saved after kickoff: ' + late.map((x) => `${x.who} (${x.label})`).join('; ') + '. The book may not take these legs pre-game, so check before the ticket goes in.'}</p> : null}
      {conf.length || errs.length || dup.length || failed.length ? (
        <div className="tablewrap"><table>
          <thead><tr><th>Line</th><th>Manager</th><th>Pick</th><th>What happened</th></tr></thead>
          <tbody>{rows(conf, 'neg')}{rows(errs, 'neg')}{rows(failed, 'neg')}{rows(dup, 'muted')}</tbody>
        </table></div>) : null}
      {report.importLog === 'table-missing' ? <p className="muted">Import log table is not set up (run supabase/migrations/002_expanded_model.sql); picks were still saved.</p> : null}
    </div>
  );
}

function ManualSave({ onSave }) {
  const { phase, run } = useSave(onSave);
  return <SaveButton phase={phase} onClick={run}>Save my pick</SaveButton>;
}

export default function PickView() {
  const store = useLeague();
  const { state } = store;
  if (!state.ready) return <Page title="This week’s picks" skeleton="pick" />;
  const week = state.pick.week || openPickWeek(state.weeks, state.nfl);
  state.pick.week = week;
  if (!week) {
    const me = state.config.you ? ident.canonical(state.config.you) : '';
    const mine = weeklyLegs(state.weeks, state.graded).filter((l) => ident.canonical(l.who) === me && (l.status === 'won' || l.status === 'lost')).sort((a, b) => b.week - a.week);
    return (
      <Page title="Picks are closed">
        <Lead title="Picks are closed" line={SEASON_OVER_TEXT}>
          <div className="htop__actions"><Link className="btn btn--big" href="/standings">See final standings</Link>
            <Link className="btn btn--secondary" href="/week">{`Open Week ${LAST_PARLAY_WEEK}`}</Link></div>
        </Lead>
        {me && !gradingPending(state) && mine.length ? (
          <Section title={`${whoLabel(me)} hit ${mine.filter((l) => l.status === 'won').length} of ${mine.length}`}>
            <div className="hstand"><ShortTable label="Your picks this season" noun="picks" head={<><th>Week</th><th>Pick</th><th className="r">Result</th></>}
              rows={mine.map((l) => <tr key={l.week + l.label}><td>{l.week}</td><td><b>{l.label}</b></td><td className={'r ' + (l.status === 'won' ? 'is-good' : 'is-dim')}>{l.status === 'won' ? 'Hit' : 'Miss'}</td></tr>)} /></div>
          </Section>) : null}
      </Page>
    );
  }
  const roster = ident.parlayRoster();
  const f = state.pick.form;
  const record = state.weeks.find((w) => w.week === week) || {};
  const payer = store.weekPayer({ week, payer: record.payer });
  const kick = store.weekKickNote(week);
  // A placed ticket is the record: its legs count as the week's picks and nothing more can be entered.
  const onTicket = placedTicketPicks(record).map((p) => ({ ...p, who: ident.canonical(p.who) }));
  const placed = onTicket.length > 0;
  const saved = (state.pick.rows || []).map((p) => ({ who: ident.canonical(p.who), source: p.source, leg: p.leg }));
  const submissions = placed ? onTicket.concat(saved.filter((s) => !onTicket.some((t) => t.who === s.who))) : saved;
  const ticket = assembleTicket(submissions, roster);
  const setF = (key, val, rerender) => { state.pick.form[key] = val; if (rerender !== false) store.emit(); };

  const storage = typeof window !== 'undefined' ? window.localStorage : null;
  if (storage && state.pick.pendingWeek !== week) { state.pick.pending = readPending(storage, week); state.pick.pendingWeek = week; }

  /** Send one pick through the store (the same path Sarge uses). */
  const sendPick = async (who, leg, source, quiet) => (await store.savePick({ week, who, leg, source, quiet })).ok;

  const submitPick = async (source) => {
    const who = ident.canonical(f.who);
    const leg = formToLeg(f);
    const errs = validatePick(leg, who, roster);
    if (errs.length) { toast(errs[0]); return false; }
    store.setYou(who);
    return sendPick(who, leg, source, false);
  };

  const retryPending = async (quiet) => {
    const p = state.pick.pending;
    if (!p) return;
    if (quiet && typeof navigator !== 'undefined' && navigator.onLine === false) return;
    await sendPick(p.who, p.leg, p.source || 'web', quiet);
  };

  const you = ident.canonical(f.who) || ident.canonical(state.config.you || '');
  const myRow = (state.pick.rows || []).map((p) => ({ ...p, who: ident.canonical(p.who) })).find((p) => p.who === you) || null;
  const myGame = myRow && myRow.leg && state.pick.games.find((g) => (myRow.leg.game || []).includes(g.home) && (myRow.leg.game || []).includes(g.away));
  const myLocked = !!(myGame && !myGame.pre);

  const importPaste = async () => {
    const text = state.pick.waText || '';
    if (!text.trim()) { toast('Paste the chat first'); return; }
    let data = {};
    let ok = false;
    try {
      const r = await fetch(PICK_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ week, import: true, text }) });
      data = await r.json().catch(() => ({}));
      ok = r.ok;
    } catch (e) { data = { error: 'Import failed: ' + e.message }; }
    if (!ok) { toast(data.error || 'Import failed'); state.pick.importReport = { error: data.error || 'Import failed' }; store.emit(); return; }
    state.pick.importReport = data;
    const n = (data.saved || []).length;
    toast(n ? `Saved ${n} pick${n === 1 ? '' : 's'}` + (data.committed ? ' — ticket proposed' : '') : 'No new picks saved');
    if (data.picks) state.pick.rows = data.picks;
    state.pick.committed = !!data.committed;
    if (data.committed) await store.loadData();
    store.emit();
  };

  const youSet = ident.canonical(f.who) || '';
  const gameValue = f.gameAway && f.gameHome ? f.gameAway + '|' + f.gameHome : '';

  return (
    <Page title={`Week ${week} picks`} sub="One bet each">
      <Lead title={!placed && state.pick.rowsWeek !== week ? `Week ${week} picks` : placed ? `Week ${week} is placed` : ticket.complete ? `All ${ticket.need} picks are in` : `${ticket.count} of ${ticket.need} picks are in`} line={placed ? '' : myRow ? 'Yours is saved. Change it any time before kickoff.' : 'Pick one bet for the ticket. You can change it until kickoff.'} />
      {state.pick.setupError ? (
        <section className="card"><div className="card__body">
          <p className="rules">{state.pick.setupError}</p>
          <p className="muted">Bradley: run supabase/picks.sql once in the Supabase SQL editor, then this board goes live for the group.</p>
        </div></section>) : null}

      {placed ? null : <PendingPick pending={state.pick.pending} onRetry={retryPending}
        onDiscard={() => { if (storage) clearPending(storage); state.pick.pending = null; store.emit(); }} />}
      {placed ? null : <MyPick week={week} row={myRow} locked={myLocked} games={state.pick.games || []} />}

      {placed ? (
        <section className="card"><div className="card__body">
          <p>{`Week ${week} is placed${record.book ? ' at ' + record.book : ''}. Picks for the next week open when this one is final.`}</p>
          <div className="inline"><Link className="btn btn--primary" href="/week">Follow it on the Week tab</Link></div>
        </div></section>) : null}

      {placed ? null : (<>
      <section className="card">
        <div className="card__head"><h2>{myRow ? 'Change your bet' : 'Enter your bet'}</h2><span className="sub">One tap, then Save · change it any time before kickoff</span></div>
        <div className="card__body form">
          {youSet && !state.pick.changeWho ? (
            <p className="pickas">Picking as <strong>{whoLabel(youSet)}</strong>
              <button type="button" className="linkbtn" onClick={() => { state.pick.changeWho = true; store.emit(); }}>Change</button></p>
          ) : (
            <div className="row">
              <div className="field field--who"><label htmlFor="pick-who">I am</label>
                <select id="pick-who" value={youSet} onChange={(e) => { state.pick.changeWho = false; store.setYou(e.target.value); }}>
                  <option value="">Select yourself</option>
                  {roster.map((n) => <option key={n} value={n}>{whoLabel(n)}</option>)}
                </select>
              </div>
            </div>
          )}
          <LineBoard games={state.pick.games} week={week} form={f} submissions={submissions} you={youSet} espn={store.espn}
            onTap={(next) => { Object.assign(state.pick.form, next, { who: f.who }); store.emit(); }}
            onClear={() => { store.resetPickForm(); store.emit(); }}
            onSave={() => submitPick('web')}
            onManual={(g) => {
              Object.assign(state.pick.form, { gameAway: g.away, gameHome: g.home, type: 'player', stat: 'recYds', label: '' });
              state.pick.manualOpen = true;
              store.emit();
              setTimeout(() => { const el = document.getElementById('pick-manual'); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
            }} />
          <details className="manual" id="pick-manual" open={!!state.pick.manualOpen} onToggle={(e) => { state.pick.manualOpen = e.currentTarget.open; }}>
          <summary>Type a pick by hand</summary>
          <div className="row">
            <label className="field"><span className="field__label">Game</span>
              <select value={gameValue} onChange={(e) => { const [away, home] = e.target.value.split('|'); state.pick.form.gameAway = away || ''; setF('gameHome', home || ''); }}>
                <option value="">Select NFL game</option>
                {state.pick.games.map((g) => <option key={g.away + '|' + g.home} value={g.away + '|' + g.home}>{g.detail + (g.pre ? '' : ' · kicked off')}</option>)}
              </select>
            </label>
            <label className="field"><span className="field__label">Market</span>
              <select value={f.type} onChange={(e) => setF('type', e.target.value)}>
                {[['ml', 'Moneyline'], ['spread', 'Spread'], ['total', 'Total'], ['player', 'Player prop'], ['first', 'Scores first']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          </div>
          <div className="row">
            {f.type === 'ml' || f.type === 'spread' || f.type === 'first' ? <label className="field"><span className="field__label">Team</span><input type="text" placeholder={f.gameAway || 'KC'} value={f.team} onChange={(e) => setF('team', e.target.value.toUpperCase())} /></label> : null}
            {f.type === 'spread' || f.type === 'total' || (f.type === 'player' && f.stat !== 'anyTD' && f.stat !== 'firstTD') ? <label className="field"><span className="field__label">Line</span><input type="number" step="any" value={f.line} onChange={(e) => setF('line', e.target.value)} /></label> : null}
            {f.type === 'total' || (f.type === 'player' && f.stat !== 'anyTD' && f.stat !== 'firstTD') ? (
              <label className="field"><span className="field__label">Side</span>
                <select value={f.side} onChange={(e) => setF('side', e.target.value)}>{[['over', 'Over'], ['under', 'Under']].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
              </label>) : null}
            {f.type === 'player' ? (
              <>
                <label className="field"><span className="field__label">Player (ESPN spelling)</span><input type="text" value={f.player} placeholder="Patrick Mahomes" onChange={(e) => setF('player', e.target.value)} /></label>
                <label className="field"><span className="field__label">Stat</span>
                  <select value={f.stat} onChange={(e) => setF('stat', e.target.value)}>{STAT_OPTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
                </label>
              </>) : null}
          </div>
          <div className="row">
            <label className="field"><span className="field__label">Label on the ticket</span><input type="text" placeholder="Chiefs ML" value={f.label} onChange={(e) => setF('label', e.target.value)} /></label>
            <label className="field"><span className="field__label">Your price (optional)</span><input type="number" placeholder="-110" value={f.odds} onChange={(e) => setF('odds', e.target.value)} /></label>
          </div>
          <div className="inline">
            <ManualSave onSave={() => submitPick('web')} />
          </div>
          </details>
        </div>
      </section>

      </>)}

      {kick ? <p className="rules rules--warn">{kick}</p> : null}
      {!placed && ticket.complete ? (
        <section className="card"><div className="card__body">
          <p className="rules">{state.pick.committed
            ? 'All 11 are in, unique, and grouped so a Michigan book can take this as one wager. Ticket is saved to the Week tab.'
            : 'All 11 are in and the ticket is legal. Copy the slip below and place $10 as one parlay. If auto-save did not fire, the commissioner can paste it from Admin.'}</p>
          <pre className="slip">{slipText(ticket, week)}</pre>
          <div className="inline">
            <button className="btn btn--primary" type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(slipText(ticket, week)); toast('Bet slip copied'); } catch (e) { toast('Copy failed'); }
            }}>Copy bet slip</button>
            <Link className="btn btn--secondary" href="/week">Open week tab</Link>
          </div>
        </div></section>) : null}

      {!placed && !ticket.complete && ticket.legs.length > 0 && rule(state.config, 'missingPicks').value === 'go-with-what-is-in' ? (
        <section className="card"><div className="card__body">
          <p className="rules">{`${ticket.count} of ${ticket.need} picks are in. League rule: ${rule(state.config, 'missingPicks').text} This is the slip so far — a proposed ticket, not a placed bet.`}</p>
          <pre className="slip">{slipText(ticket, week)}</pre>
          <div className="inline">
            <button className="btn btn--secondary" type="button" onClick={async () => {
              try { await navigator.clipboard.writeText(slipText(ticket, week)); toast('Slip so far copied'); } catch (e) { toast('Copy failed'); }
            }}>Copy slip so far</button>
          </div>
        </div></section>) : null}

      {(placed ? [] : ticket.issues || []).map((iss, i) => <p key={i} className={'rules rules--' + iss.level}>{iss.names ? `${iss.lead} ${iss.names.map((n) => whoLabel(n)).join(', ')}` : iss.text}</p>)}

      <section className="stats">
        <div className="card stat"><span className="label">Picks in</span><span className="stat__value">{`${ticket.count} / ${ticket.need}`}</span><span className="stat__delta">{placed ? 'Ticket placed' : ticket.complete ? 'Ticket ready' : 'Waiting on the room'}</span></div>
        <div className="card stat"><span className="label">Heller</span><span className="stat__value stat__value--name">Sits</span><span className="stat__delta">Does not pick</span></div>
        <div className="card stat"><span className="label">Book</span><span className="stat__value stat__value--name">Any</span><span className="stat__delta">One parlay · boosts encouraged · placed in MI or OH</span></div>
        <div className="card stat"><span className="label">Stake</span><span className="stat__value">$10</span><span className="stat__delta">{payer ? ident.nick(payer) + ' pays' : 'Last place last week pays'}</span></div>
      </section>

      {placed ? null : <p className="rules rules--info">{rule(state.config, 'pickDeadline').text + ' ' + rule(state.config, 'editsAndLocks').text}</p>}
      <section className="card">
        <div className="card__head"><h2>The 11</h2>{placed ? <span className="sub">H-Bomb sits</span> : (
          <NudgeButton className="btn--sm" week={week} missing={missingPickers(roster, submissions)}
            kick={state.nfl && state.nfl.active === week ? state.nfl.firstKickLabel || '' : ''} />)}</div>
        <div className="card__body"><div className="slots">{roster.map((name) => {
          const row = submissions.find((s) => s.who === name);
          return (
            <div key={name} className={'slot' + (row ? ' slot--in' : '')}>
              <div className="slot__who">{whoLabel(name)}</div>
              <div className="slot__pick">{row ? (row.leg.label || 'In') : 'Waiting'}</div>
              {row && row.source === 'ticket' ? null : <div className="muted">{row ? (row.source === 'whatsapp' ? 'WhatsApp' : 'Website') : '—'}</div>}
            </div>);
        })}</div></div>
      </section>

      {placed ? null : (<>
      <section className="card">
        <div className="card__head"><h2>From WhatsApp</h2><span className="sub">No bot required — paste the thread, we parse the 11</span></div>
        <div className="card__body form">
          <p className="muted">{'Paste a WhatsApp export (Export chat → Without media) or a few lines. Best format (copy from the Share button): HOLM PICK W' + week + ' / Who / Game / Type / Pick. One-liners like “Brad | Chiefs ML | KC at LV | -130” and “Brad: Chiefs ML KC at LV” also work. Picks marked for another week, unknown names and unreadable lines are listed below, not saved.'}</p>
          <label className="field"><span className="field__label">Paste</span><textarea placeholder="Paste the group chat (or a HOLM PICK block)…" value={state.pick.waText || ''} onChange={(e) => { state.pick.waText = e.target.value; store.emit(); }} /></label>
          <button className="btn btn--primary" type="button" onClick={importPaste}>Import picks</button>
          <ImportReport report={state.pick.importReport} />
        </div>
      </section>
      </>)}
      <RulesCard config={state.config} />
    </Page>
  );
}
