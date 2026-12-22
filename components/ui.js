'use client';
import { STATUS_LABEL } from '../lib/format.mjs';

export function StatusBadge({ state }) {
  return <span className={'status status--' + (state === 'unknown' ? 'unknown' : state)}>{STATUS_LABEL[state] || state}</span>;
}

export function KpiCard({ label, value, note, size, champ }) {
  const cls = 'card stat' + (size ? ' stat--' + size : '') + (champ ? ' stat--champ' : '');
  return (
    <div className={cls}>
      <span className="label">{label}</span>
      <span className="stat__value stat__value--name">{value}</span>
      <span className="stat__delta">{note || ''}</span>
    </div>
  );
}

export function Stat({ label, value, delta, valueClass, valueStyle }) {
  return (
    <div className="card stat">
      <span className="label">{label}</span>
      <span className={'stat__value' + (valueClass ? ' ' + valueClass : '')} style={valueStyle}>{value}</span>
      <span className="stat__delta">{delta || ''}</span>
    </div>
  );
}

export function CardHead({ title, sub, h = 'h2', children }) {
  const H = h;
  return (
    <div className="card__head">
      <H className={h === 'h3' ? 'h3' : undefined}>{title}</H>
      {sub ? <span className="sub">{sub}</span> : null}
      {children}
    </div>
  );
}

/** A card body for data that failed to load, with the way to try again. */
export function LoadFailed({ what }) {
  return (
    <div className="empty">
      <p>{`${what} did not load.`}</p>
      <button className="btn btn--secondary btn--sm" type="button" onClick={() => window.location.reload()}>Reload the page</button>
    </div>
  );
}
