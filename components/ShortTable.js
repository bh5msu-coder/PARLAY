'use client';
import { useState } from 'react';

/** A plain table that shows its first rows on phones (six, or five with max={5}), with a button for the rest. Desktop shows every row. */
export default function ShortTable({ head, rows, label, max = 6, noun = '' }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="tablewrap"><table className={'short' + (max === 5 ? ' short--5' : '') + (open ? ' short--open' : '')} aria-label={label}>
        <thead><tr>{head}</tr></thead>
        <tbody>{rows}</tbody>
      </table></div>
      {rows.length > max ? <button type="button" className="btn btn--secondary short__btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? (noun ? 'Show fewer' : `Show the top ${max}`) : `Show all ${rows.length}${noun ? ' ' + noun : ''}`}</button> : null}
    </>
  );
}
