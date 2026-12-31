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

/** One burst when a champion is known. `id` is remembered on this device, so each person sees it once. */
export function ChampionBurst({ id }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (still()) return undefined;
    try {
      if (localStorage.getItem(id)) return undefined;
      localStorage.setItem(id, '1');
    } catch (e) { return undefined; }
    setOn(true);
    const t = setTimeout(() => setOn(false), 1800);
    return () => clearTimeout(t);
  }, [id]);
  if (!on) return null;
  return (
    <span className="burst" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => (
      <i key={i} style={{ '--x': `${Math.round(Math.cos(i * 0.7) * (90 + (i % 5) * 34))}px`, '--y': `${120 + (i % 6) * 30}px`, '--r': `${i * 67}deg`, animationDelay: (i % 4) * 30 + 'ms' }} />))}</span>
  );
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
