'use client';
import { useState } from 'react';

/** A plain table that shows its first six rows on phones, with a button for the rest. Desktop shows every row. */
export default function ShortTable({ head, rows, label }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="tablewrap"><table className={'short' + (open ? ' short--open' : '')} aria-label={label}>
        <thead><tr>{head}</tr></thead>
        <tbody>{rows}</tbody>
      </table></div>
      {rows.length > 6 ? <button type="button" className="btn btn--secondary short__btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Show the top 6' : `Show all ${rows.length}`}</button> : null}
    </>
  );
}
