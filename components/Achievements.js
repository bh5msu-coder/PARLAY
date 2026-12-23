'use client';
import { useState } from 'react';
import { whoLabel } from '../lib/ident.mjs';
import { awardRows } from '../lib/achievements.mjs';

/** Awards from recorded picks only. The two records (season tape, weekly bets file) are never
 *  mixed: one segmented switch picks which one you are looking at. */
export default function Achievements({ groups }) {
  const [pick, setPick] = useState(0);
  const g = groups[Math.min(pick, groups.length - 1)];
  const { rows, always } = g ? awardRows(g.legs, g.source) : { rows: [], always: null };
  const onAll = !always ? '' : always.all ? ` All ${always.who.length} parlay managers have been on all ${always.tickets} tickets.` : ` On all ${always.tickets} tickets: ${always.who.map((w) => whoLabel(w)).join(', ')}.`;
  return (
    <section className="plain" aria-label="Parlay awards">
      {groups.length > 1 ? (
        <div className="seg awards__seg" role="group" aria-label="Which record">
          {groups.map((x, i) => (
            <button key={x.source} type="button" className="seg__btn" aria-pressed={i === pick} onClick={() => setPick(i)}>{x.title}</button>))}
        </div>) : null}
      {rows.length ? (
        <ul className="awards">{rows.map((r) => (
          <li key={r.id + r.who} title={r.what}>
            <div><span className="awards__label">{r.label}</span><span className="awards__who">{whoLabel(r.who)}</span></div>
            <div className="awards__val"><span>{r.value}</span>{r.now ? <span className="awards__now">{`Now ${r.now}`}</span> : null}{r.n < 5 && !r.now ? <span className="awards__now">Small sample</span> : null}</div>
          </li>))}</ul>
      ) : <p className="muted">No awards yet. They start once picks are graded.</p>}
      <p className="muted small">{`Counts decided picks only.${onAll}`}</p>
    </section>
  );
}
