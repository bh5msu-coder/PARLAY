'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const still = () => typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The top of a page: the finding as a sentence, one line of support, then the line about you.
 *  `settling` keeps the space but hides the words until current nicknames load. */
export function Lead({ title, line, you, children, settling }) {
  return (
    <section className={'lead' + (settling ? ' lead--settling' : '')}>
      <h2 className="lead__h">{title}</h2>
      {line ? <p className="lead__p">{line}</p> : null}
      {you ? <p className="lead__you">{you}</p> : null}
      {children}
    </section>
  );
}

/** A section with a heading, one note, and its content. No box. */
export function Section({ title, note, children, id }) {
  return (
    <section className="hsec" aria-label={title} id={id}>
      <h2 className="hsec__h">{title}</h2>
      {note ? <p className="hsec__note">{note}</p> : null}
      {children}
    </section>
  );
}

/** Inline style that puts the sliding pill of a `.tabs--glide` row on item `i` of `n`. */
export const glide = (i, n) => ({ '--i': Math.max(0, i), '--n': n });

/** One bar on a 0 to 1 scale, with an optional upright mark. `i` staggers the entrance down a table. */
export function RateBar({ rate, i = 0, me, mark }) {
  return (
    <span className="rate" aria-hidden="true">
      <span className={me ? 'is-me' : undefined} style={{ width: Math.round((rate || 0) * 1000) / 10 + '%', animationDelay: Math.min(i * 10, 100) + 'ms' }} />
      {mark == null ? null : <i style={{ left: mark * 100 + '%' }} />}
    </span>
  );
}

/** Rows that change order slide to their new place instead of jumping. Give each row `ref={swap(key)}`.
 *  Pass null while the order is not known yet, so the first real order just appears. */
export function useSwap(order) {
  const els = useRef({});
  const tops = useRef({});
  useLayoutEffect(() => {
    if (order == null) { tops.current = {}; return; }
    const next = {};
    for (const [k, el] of Object.entries(els.current)) {
      if (!el) continue;
      next[k] = el.offsetTop;
      const d = tops.current[k] == null ? 0 : tops.current[k] - next[k];
      if (d && el.animate && !still()) el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
    }
    tops.current = next;
  }, [order]);
  return (k) => (el) => { els.current[k] = el; };
}

/** A number that rolls up into place when it changes. The first value just shows. */
export function Roll({ children }) {
  const ref = useRef(null);
  const last = useRef(children);
  useEffect(() => {
    if (last.current === children) return;
    last.current = children;
    if (ref.current && ref.current.animate && !still()) ref.current.animate([{ transform: 'translateY(.5em)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
  }, [children]);
  return <span ref={ref} className="roll">{children}</span>;
}

const TURN_MS = 2600;

/** The champion's trophy. It turns once, the first time this device sees it on screen, then stays still. The clip opens
 *  and closes on the same pose as the still, so the swap does not show. `id` is what the device remembers. */
export function ChampionTrophy({ id, still: art, turn, alt }) {
  const [src, setSrc] = useState(art);
  useEffect(() => {
    if (still()) return undefined;
    try { if (localStorage.getItem(id)) return undefined; } catch (e) { return undefined; }
    let url = '', timer = 0, clip = null, off = false;
    const play = () => {
      if (off || url || !clip || document.hidden) return;
      try { localStorage.setItem(id, '1'); } catch (e) { return; }
      // A fresh object URL always starts at the first frame; a cached address may resume part way.
      url = URL.createObjectURL(clip);
      setSrc(url);
      timer = setTimeout(() => setSrc(art), TURN_MS);
    };
    fetch(turn).then((r) => (r.ok ? r.blob() : null)).then((b) => { clip = b; play(); }).catch(() => {});
    document.addEventListener('visibilitychange', play);
    return () => { off = true; clearTimeout(timer); document.removeEventListener('visibilitychange', play); if (url) URL.revokeObjectURL(url); };
  }, [id, art, turn]);
  return <img className="trophy" src={src} width="720" height="900" alt={alt} />;
}

/** Slanted yard lines and grain behind the top of the page. Decoration only. */
export function Field() {
  const lines = [];
  for (let k = 0; k < 12; k += 1) {
    const x = 120 + k * 76;
    lines.push(`M${x} -10 L${x - 190} 640`);
    for (let h = 1; h < 5; h += 1) lines.push(`M${x - 43 + h * 15} 150 l-5 16`, `M${x - 95 + h * 15} 330 l-5 16`);
  }
  return (
    <div className="field-art" aria-hidden="true">
      <svg className="field-art__lines" viewBox="0 0 760 620" preserveAspectRatio="xMaxYMin slice" fill="none" stroke="currentColor" strokeWidth="2.5"><path d={lines.join(' ')} /></svg>
      <svg className="field-art__grain"><filter id="field-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter><rect width="100%" height="100%" filter="url(#field-grain)" /></svg>
    </div>
  );
}
