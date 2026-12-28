'use client';
import { iouLedger } from '../lib/iou.mjs';
import { fmtMoney } from '../lib/format.mjs';
import { ident, whoLabel } from '../lib/ident.mjs';
import { Section } from './Look';

/** Season money: stakes against recorded payments and payouts, per manager. "Not entered" means no
 *  payment is on file, not that someone is unpaid. No payment dates are shown. */
export default function SeasonMoney({ store }) {
  const { state } = store;
  const weeks = (state.weeks || []).filter((w) => (w.legs || []).length);
  const tickets = weeks.map((w) => ({ week: w.week, stake: w.stake || 10, payers: store.weekPayers(w) }));
  const payments = [];
  for (const w of weeks) {
    const fromWeek = (w.contributions || []).map((c) => Object.assign({ week: w.week }, c));
    const rows = fromWeek.length ? fromWeek : (state.payments || []).filter((p) => p.week === w.week);
    payments.push(...rows);
  }
  const led = iouLedger(tickets, payments);
  if (!led.people.length) return null;
  const me = state.config.you ? ident.canonical(state.config.you) : '';
  return (
    <Section title="Who bought the tickets" note={`Recorded ${fmtMoney(led.totals.recorded)} of ${fmtMoney(led.totals.owed)} in stakes. Got covered means someone else paid that share. Not on file only means no payment is entered here.`}>
      <div className="hstand"><div className="tablewrap"><table aria-label="Season money">
        <thead><tr><th scope="col">Manager</th><th scope="col" className="r">Stakes</th><th scope="col" className="r">Paid</th><th scope="col" className="r hide-m">Got covered</th><th scope="col" className="r hide-m">Covered</th><th scope="col" className="r">Not on file</th></tr></thead>
        <tbody>
          {led.people.slice().sort((a, b) => b.owed - a.owed || a.who.localeCompare(b.who)).map((p) => (
            <tr key={p.who} className={p.who === me ? 'me' : ''}>
              <td><b>{whoLabel(p.who)}</b></td>
              <td className="r">{fmtMoney(p.owed)}</td>
              <td className="r">{fmtMoney(p.paid)}</td>
              <td className="r hide-m">{p.coveredByOthers ? fmtMoney(p.coveredByOthers) : '–'}</td>
              <td className="r hide-m">{p.coveredForOthers ? fmtMoney(p.coveredForOthers) : '–'}</td>
              <td className="r muted">{p.open ? fmtMoney(p.open) : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </Section>
  );
}
