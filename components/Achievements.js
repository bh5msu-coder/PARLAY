'use client';
import { Lead } from './Look';
import { whoLabel } from '../lib/ident.mjs';
import { awardRows } from '../lib/achievements.mjs';

/** Awards from this season's recorded picks. `lead` puts the best picker in the page headline. */
export default function Achievements({ legs, source, lead }) {
  const { rows, always } = awardRows(legs, source);
  const onAll = !always ? '' : always.all ? ` All ${always.who.length} parlay managers were on all ${always.tickets} tickets.` : ` On all ${always.tickets} tickets: ${always.who.map((w) => whoLabel(w)).join(', ')}.`;
  const best = rows.filter((r) => r.id === 'lock');
  const head = best.length === 1 ? `${whoLabel(best[0].who)} made the best picks` : 'Awards';
  const note = `${best.length === 1 ? `${best[0].value}. ` : ''}Counts decided picks only.${onAll}`;
  return (
    <>
      {lead ? <Lead title={head} line={note} /> : <h2 className="hsec__h">{head}</h2>}
      {rows.length ? (
        <ul className="awards">{rows.map((r) => (
          <li key={r.id + r.who} title={r.what}>
            <div><span className="awards__label">{r.label}</span><span className="awards__who">{whoLabel(r.who)}</span></div>
            <div className="awards__val"><span>{r.value}</span>{r.now ? <span className="awards__now">{`Now ${r.now}`}</span> : null}{r.n < 5 && !r.now ? <span className="awards__now">Small sample</span> : null}</div>
          </li>))}</ul>
      ) : <p className="muted">No awards yet. They start once picks are graded.</p>}
    </>
  );
}
