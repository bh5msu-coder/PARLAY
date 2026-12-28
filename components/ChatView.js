'use client';
import { LoadFailed } from './ui';
import { Lead, Section } from './Look';
import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { buildReceipt, ident, lorePerson, RIVALRIES, whoLabel } from '../lib/ident.mjs';
import { saveTape, shareTape, tapeCanvas } from '../lib/tape.mjs';
import { CHAT_LS, lsGet, lsSet, toast } from '../lib/clients.mjs';
import { DEFAULT_CHAT_URL } from '../lib/pick-form.mjs';
import SmackFeed from './SmackFeed';
import { cachedHistory, historyLegs, historyTickets, loadHistory } from '../lib/history.mjs';
import { weeklyLegs, weeklyTickets } from '../lib/stats.mjs';

/** Seasons each side finished ahead, as one split bar, then the career lines side by side. */
function HeadToHead({ a, b, rec }) {
  const n = rec.aBetter + rec.bBetter;
  const A = whoLabel(a.name);
  const B = whoLabel(b.name);
  const pf = (s) => (s && s.pf ? s.pf.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '–');
  return (
    <div className="h2h">
      {n ? <>
        <p className="h2h__names"><span><b>{rec.aBetter}</b> {A}</span><span className="h2h__what">Seasons finished ahead</span><span>{B} <b>{rec.bBetter}</b></span></p>
        <div className="h2h__bar" aria-hidden="true"><i style={{ flexGrow: rec.aBetter }} /><i style={{ flexGrow: rec.bBetter }} /></div>
      </> : <p className="muted">These two have no shared season on file.</p>}
      <div className="hstand"><div className="tablewrap"><table aria-label={`${A} against ${B}`}>
        <thead><tr><th>Head to head</th><th className="r">{A}</th><th className="r">{B}</th></tr></thead>
        <tbody>
          <tr><td>Titles</td><td className="r">{rec.titlesA.length}</td><td className="r">{rec.titlesB.length}</td></tr>
          <tr><td>Last places</td><td className="r">{rec.lastA.length}</td><td className="r">{rec.lastB.length}</td></tr>
          <tr><td>2025 points</td><td className="r">{pf(rec.a25)}</td><td className="r">{pf(rec.b25)}</td></tr>
        </tbody>
      </table></div></div>
    </div>
  );
}

/** A league person under the name the site shows, so receipts and the page agree. */
const person = (id) => { const p = lorePerson(id); return p ? { ...p, nick: whoLabel(p.name) } : p; };

export default function ChatView() {
  const store = useLeague();
  const { state } = store;
  const router = useRouter();
  const params = useSearchParams();
  const boxRef = useRef(null);
  const [drafts, setDrafts] = useState([]);
  const [text, setText] = useState('');
  const youNick = state.config.you ? ident.nick(state.config.you) : '';
  const [who, setWho] = useState('');

  const [history, setHistory] = useState(cachedHistory());
  useEffect(() => { setDrafts(lsGet(CHAT_LS, [])); }, []);
  useEffect(() => { let live = true; loadHistory().then((h) => { if (live) setHistory(h); }); return () => { live = false; }; }, []);
  useEffect(() => {
    if (state.pendingChatDraft) {
      setText(state.pendingChatDraft);
      state.pendingChatDraft = '';
      setTimeout(() => boxRef.current && boxRef.current.focus(), 0);
    }
  });

  if (!state.ready) return <Page title="Chat" skeleton="chat" />;
  const sub = 'Receipts from real finishes';
  if (!ident.lore) return <Page title="Chat" sub={sub}><div className="card"><LoadFailed what="League history" /></div></Page>;

  const pair = {
    a: person(params.get('a') || 'meltser') || person('meltser') || ident.people[0],
    b: person(params.get('b') || 'heller') || person('heller') || ident.people[0],
  };
  const rec = buildReceipt(pair.a, pair.b);
  const named = RIVALRIES.find((r) => r.a === pair.a.id && r.b === pair.b.id);
  const same = pair.a.id === pair.b.id;
  const pairName = (r) => (r.a === r.b ? whoLabel(person(r.a).name) : [r.a, r.b].map((id) => whoLabel(person(id).name)).join(' and '));
  const chatUrl = state.config.chat || DEFAULT_CHAT_URL;
  const whoValue = who || youNick || (ident.people[0].nick || ident.people[0].name);

  const openPair = (a, b, draft) => {
    if (draft) state.pendingChatDraft = draft;
    router.push('/chat?a=' + encodeURIComponent(a) + '&b=' + encodeURIComponent(b));
    store.emit();
  };
  const share = (t, by) => {
    const line = (by ? by + ': ' : '') + t;
    window.open('https://wa.me/?text=' + encodeURIComponent(line + '\n\nHolm chat: ' + chatUrl), '_blank');
  };
  const receiptText = (r) => (whoValue ? whoValue + ': ' : '') + r.line + '\n' + r.stat + '\n\nHolm chat: ' + chatUrl;
  const shareReceipt = (r) => share(r.line + '\n' + r.stat, whoValue);
  const shareBoth = (pa, pb, r) => shareTape(tapeCanvas(pa, pb, r), pa, pb, receiptText(r));
  const pairSelect = (which, current, otherId) => (
    <select value={current} onChange={(e) => {
      const id = e.target.value;
      openPair(which === 'a' ? id : otherId, which === 'b' ? id : otherId);
    }}>{ident.people.map((p) => <option key={p.id} value={p.id}>{whoLabel(p.name)}</option>)}</select>
  );
  const pin = () => {
    const t = text.trim();
    if (!t) { toast('Write something first'); return; }
    const next = [{ who: whoValue, text: t, at: Date.now() }].concat(lsGet(CHAT_LS, [])).slice(0, 40);
    lsSet(CHAT_LS, next);
    setText('');
    setDrafts(next);
    toast('Pinned locally');
  };

  return (
    <Page title="Chat" sub={sub}>
      <section id="chat-receipt">
        <div className="rivalpick">
          <label className="field"><span className="field__label">Pick a rivalry</span>
            <select value={named ? named.title : ''} onChange={(e) => { const r = RIVALRIES.find((x) => x.title === e.target.value); if (r) openPair(r.a, r.b); }}>
              {named ? null : <option value="">Your own matchup</option>}
              {RIVALRIES.map((r) => <option key={r.title} value={r.title}>{pairName(r)}</option>)}
            </select></label>
          <label className="field"><span className="field__label">Or you</span>{pairSelect('a', pair.a.id, pair.b.id)}</label>
          <label className="field"><span className="field__label">Against</span>{pairSelect('b', pair.b.id, pair.a.id)}</label>
        </div>
        <Lead title={named ? named.title : same ? whoLabel(pair.a.name) : `${whoLabel(pair.a.name)} against ${whoLabel(pair.b.name)}`} line={rec.line}>
          <div className="htop__actions">
            <button className="btn btn--big" type="button" onClick={() => shareBoth(pair.a, pair.b, rec)}>Share the receipt</button>
            <button className="btn btn--secondary" type="button" onClick={() => shareReceipt(rec)}>Text only</button>
            <details className="more more--down savemenu"><summary className="btn btn--secondary">Save image</summary>
              <div className="more__list">{[['png', 'PNG'], ['jpeg', 'JPEG'], ['pdf', 'PDF']].map(([k, t]) => (
                <button key={k} type="button" onClick={(e) => { saveTape(tapeCanvas(pair.a, pair.b, rec), pair.a, pair.b, k); e.currentTarget.closest('details').open = false; }}>{t}</button>))}</div>
            </details>
          </div>
        </Lead>
        {same ? null : <HeadToHead a={pair.a} b={pair.b} rec={rec} />}
      </section>

      <SmackFeed
        records={[
          ...(history ? [{ legs: historyLegs(history), tickets: historyTickets(history), source: 'parlay-history.json' }] : []),
          { legs: weeklyLegs(state.weeks, state.graded), tickets: weeklyTickets(state.weeks, state.graded), source: 'league database' },
        ]}
        onDraft={(t) => { setText(t); setTimeout(() => boxRef.current && boxRef.current.focus(), 0); }}
        onShare={(t) => share(t, whoValue)} />

      <Section title="Other receipts" note="Counted from final places, 2010 to 2025.">
        <div className="chatlog">{RIVALRIES.filter((r) => r !== named).map((r) => {
          const pa = person(r.a);
          const pb = person(r.b);
          if (!pa || !pb) return null;
          const card = buildReceipt(pa, pb);
          return (
            <article key={r.title} className="chatline">
              <h3 className="chatline__h">{r.title}</h3>
              <p className="chatline__pair">{pairName(r)}</p>
              <p className="chatline__text is-open">{card.line}</p>
              <div className="inline chatline__acts">
                <button className="btn btn--secondary btn--sm" type="button" onClick={() => shareBoth(pa, pb, card)}>Share</button>
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => shareReceipt(card)}>Text only</button>
                <button className="btn btn--ghost btn--sm" type="button" onClick={() => openPair(r.a, r.b, card.line + '\n' + card.stat)}>Use as draft</button>
              </div>
            </article>);
        })}</div>
      </Section>

      <Section title="Write a line">
        <div className="form writeline">
          <div className="field"><label htmlFor="chat-who">I am</label>
            <select id="chat-who" value={whoValue} onChange={(e) => setWho(e.target.value)}>{ident.people.map((p) => <option key={p.id} value={p.nick || p.name}>{whoLabel(p.name)}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="chat-box">Your message</label>
            <textarea id="chat-box" ref={boxRef} placeholder="Titles, finishes and points are fair game." value={text} onChange={(e) => setText(e.target.value)} />
          </div>
          <div className="inline">
            <button className="btn btn--secondary" type="button" onClick={() => { const t = text.trim(); if (!t) { toast('Write something first'); return; } share(t, whoValue); }}>Share to WhatsApp</button>
            <button className="btn btn--secondary" type="button" onClick={pin}>Pin on this phone</button>
            {state.config.chat ? <a className="btn btn--ghost" href={state.config.chat} target="_blank" rel="noopener">Open group</a> : null}
          </div>
        </div>
      </Section>

      {drafts.length ? (
        <Section title="Pinned on this phone" note="Not synced anywhere.">
          <div className="chatlog">{drafts.map((d, i) => (
            <div key={i} className="chatline"><p className="chatline__pair">{d.who}</p><p className="chatline__text is-open">{d.text}</p></div>))}</div>
        </Section>) : null}
    </Page>
  );
}
