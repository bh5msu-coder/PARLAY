'use client';
import { parlaySeasonOver } from '../lib/parlay-season.mjs';
import Link from 'next/link';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { ScoreNotice } from './Skeletons';
import { scoreNotice } from '../lib/load-status.mjs';
import { fmtMoney } from '../lib/format.mjs';
import { ident, sitHandle, whoLabel } from '../lib/ident.mjs';
import { computeBettingStyles, computeStandings, leagueLegTally, rankLabels, parlayExtras, streakText, styleNick, tallyRate, TYPE_LABELS } from '../lib/standings.mjs';
import { nickBeside, standingsSummary, ticketRows } from '../lib/standings-summary.mjs';
import { SelectionCharts } from './Dashboard';
import ShortTable from './ShortTable';
import StakeReturnChart from './charts/StakeReturnChart';
import { weeklyLegs, weeklyTickets, ticketTotals } from '../lib/stats.mjs';
import SeasonMoney from './SeasonMoney';

export function ParlayExtras({ weeks, graded }) {
  const { types, fav, dog, killList } = parlayExtras(weeks, graded);
  const sideRow = (label, pair) => {
    const t = tallyRate(pair[0], pair[1]);
    return <tr key={label}><td>{label}</td><td className="r num">{String(t.n)}</td><td className="r num">{t.rate == null ? '–' : Math.round(t.rate * 100) + '%'}</td></tr>;
  };
  return (
    <div className="two">
      <section className="card half">
        <div className="card__head"><h2>By bet type</h2></div>
        <div className="tablewrap"><table>
          <thead><tr><th>Market</th><th className="r">Settled</th><th className="r">Hit</th><th className="r">Miss</th><th className="r">Hit&nbsp;%</th></tr></thead>
          <tbody>{Object.keys(types).map((k) => {
            const t = tallyRate(types[k][0], types[k][1]);
            return (
              <tr key={k}>
                <td>{TYPE_LABELS[k]}</td>
                <td className="r num">{String(t.n)}</td>
                <td className="r num pos">{String(t.hit)}</td>
                <td className="r num neg">{String(t.miss)}</td>
                <td className="r num">{t.rate == null ? '–' : Math.round(t.rate * 100) + '%'}</td>
              </tr>);
          })}</tbody>
        </table></div>
      </section>
      <section className="card half">
        <div className="card__head"><h2>Style &amp; damage</h2></div>
        <div className="tablewrap"><table>
          <thead><tr><th>Favorites vs dogs</th><th className="r">N</th><th className="r">Hit&nbsp;%</th></tr></thead>
          <tbody>{sideRow('Favorites (minus odds)', fav)}{sideRow('Dogs / plus-odds SGPs', dog)}</tbody>
        </table></div>
        <div className="card__head"><h3 className="h3">Ticket killers</h3></div>
        {killList.length ? (
          <div className="tablewrap"><table>
            <thead><tr><th>Manager</th><th className="r">Busts</th></tr></thead>
            <tbody>{killList.map(([who, n]) => <tr key={who}><td>{whoLabel(who)}</td><td className="r num neg">{String(n)}</td></tr>)}</tbody>
          </table></div>
        ) : <div className="empty">No missed legs on file yet. <Link href="/week">See this week’s legs</Link></div>}
      </section>
    </div>
  );
}

/** Standings: regular-season weeks only (lib/parlay-season.mjs). */
export default function StandingsView() {
  const store = useLeague();
  const { state } = store;
  if (!state.ready) return <Page title="Standings" skeleton="standings" />;
  const { weeks, graded, config } = state;
  // Every money figure on this page names payers the same way as the Week and Money pages.
  const payersOf = (w) => store.weekPayers(w);
  const rows = computeStandings(weeks, graded, config, payersOf);
  const ranks = rankLabels(rows);
  const tickets = weeklyTickets(weeks, graded);
  const styles = computeBettingStyles(weeks, graded, payersOf);
  const top = standingsSummary({ rows, totals: ticketTotals(tickets), tally: leagueLegTally(weeks, graded), over: parlaySeasonOver(state.nfl), label: whoLabel, money: fmtMoney });
  const payersByWeek = Object.fromEntries(weeks.map((w) => [w.week, payersOf(w).map((p) => whoLabel(p)).join(', ')]));
  const me = config.you ? ident.canonical(config.you) : '';
  const sits = (config.abstain || []).map((a) => sitHandle(a));

  return (
    <Page title="Standings" sub="The parlay season, regular season weeks only">
      <ScoreNotice notice={scoreNotice(graded, { weeks: weeks.map((w) => w.week) })} onRetry={() => store.refreshScores(true)} />
      <section className="plain plain--lead plain--page" aria-label="Managers">
        <h2 className="verdict__head">{top.head}</h2>
        <p className="verdict__lead">{top.line}</p>
        <div className="tablewrap"><table aria-label="Managers">
          <thead><tr>
            <th className="hide-m">Rank</th><th>Manager</th>
            <th className="r only-m">Record</th><th className="r hide-m">Hit</th><th className="r hide-m">Miss</th>
            <th className="r">Hit<span className="hide-m"> rate</span></th><th className="r">Busts</th><th className="r">Run</th><th className="r hide-m">Paid</th>
          </tr></thead>
          <tbody>{rows.map((r, i) => {
            const n = r.hit + r.miss;
            const rate = n ? r.hit / n : null;
            const main = whoLabel(r.who);
            const extra = nickBeside(main, styleNick(r.who, styles, weeks.length), r.who);
            return (
              <tr key={r.who} className={r.who === me ? 'me' : ''}>
                <td className="rank hide-m">{ranks[i]}</td>
                <td><b>{main}</b>{extra ? <span className="muted hide-m">{' ' + extra}</span> : null}</td>
                <td className="r num only-m">{`${r.hit}–${r.miss}`}</td>
                <td className="r num hide-m">{r.hit}</td><td className="r num hide-m">{r.miss}</td>
                <td className={'r num ' + (rate == null ? '' : rate >= 0.6 ? 'pos' : rate < 0.4 ? 'neg' : '')}>{rate == null ? '–' : Math.round(rate * 100) + '%'}</td>
                <td className="r num">{r.busts}</td>
                <td className="r num">{streakText(r.streak)}</td>
                <td className="r num hide-m">{fmtMoney(r.paid)}</td>
              </tr>);
          })}</tbody>
        </table></div>
        <p className="muted small">{`Ranked by hit rate, then fewest busts.${sits.length ? ` ${sits.join(' and ')} ${sits.length > 1 ? 'sit' : 'sits'} the ticket.` : ''}`}</p>
      </section>

      <section className="plain plain--page" aria-label="Tickets">
        <h2 className="plain__h">Tickets</h2>
        <ShortTable label="Tickets" max={5} noun="tickets" head={<><th>Week</th><th className="hide-m">Payer</th><th className="r">Legs hit</th><th className="r">Slip said</th><th className="r">Paid out</th></>}
          rows={ticketRows(tickets).map((t) => (
            <tr key={t.week}>
              <td><b>{t.week}</b></td>
              <td className="hide-m">{payersByWeek[t.week] || '–'}</td>
              <td className="r num">{t.legs}</td>
              <td className="r num">{t.slip == null ? <span className="muted">None</span> : fmtMoney(t.slip)}</td>
              <td className="r num">{typeof t.paid === 'number' ? fmtMoney(t.paid) : <span className="muted">{t.paid}</span>}</td>
            </tr>))} />
        <p className="muted small">&ldquo;Slip said&rdquo; is what the sportsbook slip would have paid. None means no slip amount is on file.</p>
        <StakeReturnChart tickets={tickets} />
      </section>

      <SelectionCharts legs={weeklyLegs(weeks, graded)} sourceNote="League database + live grades · decided picks only" />
      <SeasonMoney store={store} />
    </Page>
  );
}
