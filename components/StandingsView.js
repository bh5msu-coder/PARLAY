'use client';
import { parlaySeasonOver } from '../lib/parlay-season.mjs';
import Link from 'next/link';
import { useLeague } from './LeagueProvider';
import { Page } from './Topbar';
import { ScoreNotice } from './Skeletons';
import { gradingPending, scoreNotice } from '../lib/load-status.mjs';
import { fmtMoney } from '../lib/format.mjs';
import { ident, sitHandle, whoLabel } from '../lib/ident.mjs';
import { computeBettingStyles, computeStandings, leagueLegTally, rankLabels, parlayExtras, streakText, styleNick, tallyRate } from '../lib/standings.mjs';
import { nickBeside, standingsSummary, ticketRows } from '../lib/standings-summary.mjs';
import { SelectionCharts } from './Dashboard';
import ShortTable from './ShortTable';
import StakeReturnChart from './charts/StakeReturnChart';
import { weeklyLegs, weeklyTickets, ticketTotals } from '../lib/stats.mjs';
import { Lead, RateBar, Section } from './Look';
import { closestTicket, favDogHead, standingLine } from '../lib/headlines.mjs';

const side = (label, pair) => { const t = tallyRate(pair[0], pair[1]); return { label, n: t.n, rate: t.rate, rec: `${pair[0]}–${pair[1]}` }; };

/** The Fun tab on Stats: favorites against underdogs, and whose misses sank tickets alone or together. */
export function ParlayExtras({ weeks, graded }) {
  const { fav, dog, killList } = parlayExtras(weeks, graded);
  const rows = [side('Favorites', fav), side('Underdogs and plus-odds', dog)];
  return (
    <>
      <Lead title={favDogHead(fav, dog)} line="A favorite is any pick at minus odds. Same-game parlays at plus odds count with the underdogs." />
      <div className="hstand"><div className="tablewrap"><table aria-label="Favorites and underdogs">
        <thead><tr><th>Side</th><th className="hide-m"><span className="sr-only">Bar</span></th><th className="r">Hit rate</th><th className="r">Record</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.label}><td><b>{r.label}</b>{r.n < 5 ? <span className="muted"> small sample</span> : null}</td><td className="hide-m rate-cell"><RateBar rate={r.rate} i={i} mark={0.5} /></td><td className="r bign">{r.rate == null ? '–' : Math.round(r.rate * 100) + '%'}</td><td className="r">{r.rec}</td></tr>))}</tbody>
      </table></div></div>
      <Section title="Ticket killers" note="Busts pinned on each manager. One ticket can have several.">
        {killList.length ? (
          <ul className="hits">{killList.map(([who, n], i) => (
            <li key={who}><b>{whoLabel(who)}</b><RateBar rate={n / killList[0][1]} i={i} /><span className="hits__n">{n}</span></li>))}</ul>
        ) : <div className="empty">No missed legs on file yet. <Link href="/week">See this week’s legs</Link></div>}
      </Section>
    </>
  );
}

/** Standings: regular-season weeks only (lib/parlay-season.mjs). */
export default function StandingsView() {
  const store = useLeague();
  const { state } = store;
  if (!state.ready) return <Page title="Standings" skeleton="standings" />;
  const { weeks, graded, config } = state;
  // Every payer on this page is named the same way as on the Week and Money pages.
  const payersOf = (w) => store.weekPayers(w);
  if (gradingPending(state)) return <Page title="Standings" skeleton="standings" wait />;
  const rows = computeStandings(weeks, graded, config, payersOf);
  const ranks = rankLabels(rows);
  const tickets = weeklyTickets(weeks, graded);
  const styles = computeBettingStyles(weeks, graded, payersOf);
  const over = parlaySeasonOver(state.nfl);
  const top = standingsSummary({ rows, totals: ticketTotals(tickets), tally: leagueLegTally(weeks, graded), over, label: whoLabel, money: fmtMoney });
  const payersByWeek = Object.fromEntries(weeks.map((w) => [w.week, payersOf(w).map((p) => whoLabel(p)).join(', ')]));
  const me = config.you ? ident.canonical(config.you) : '';
  const mine = rows.findIndex((r) => r.who === me);
  const sits = (config.abstain || []).map((a) => sitHandle(a));
  const close = closestTicket(tickets);

  return (
    <Page title="Standings" sub="Parlay season, regular season weeks only">
      <ScoreNotice notice={scoreNotice(graded, { weeks: weeks.map((w) => w.week) })} onRetry={() => store.refreshScores(true)} />
      <Lead title={top.head} line={top.line} you={standingLine(whoLabel(me), rows[mine], ranks[mine], over)}>
        <div className="hstand"><div className="tablewrap"><table aria-label="Managers">
          <thead><tr>
            <th className="hide-m">Rank</th><th>Manager</th><th className="hide-m rate-cell"><span className="sr-only">Bar</span></th>
            <th className="r">Hit rate</th><th className="r">Record</th><th className="r">Run</th><th className="r hide-m">Busts</th><th className="r hide-m">Paid</th>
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
                <td className="hide-m rate-cell"><RateBar rate={rate} i={i} me={r.who === me} /></td>
                <td className="r bign">{rate == null ? '–' : Math.round(rate * 100) + '%'}</td>
                <td className="r">{`${r.hit}–${r.miss}`}</td>
                <td className="r">{streakText(r.streak)}</td>
                <td className="r hide-m">{r.busts}</td>
                <td className="r hide-m">{fmtMoney(r.paid)}</td>
              </tr>);
          })}</tbody>
        </table></div></div>
        <p className="hsec__note small">{`Ranked by hit rate, then fewest busts.${sits.length ? ` ${sits.join(' and ')} ${sits.length > 1 ? 'sit' : 'sits'} the ticket.` : ''}`}</p>
      </Lead>

      <Section title={close ? `Week ${close.week} came closest` : 'Tickets'} note="Slip said is what the sportsbook would have paid. A dash means no amount is on file.">
        <div className="hstand"><ShortTable label="Tickets" max={5} noun="tickets" head={<><th>Week</th><th>Legs hit</th><th className="hide-m rate-cell"><span className="sr-only">Bar</span></th><th className="hide-m">Payer</th><th className="r">Slip said</th><th className="r">Paid out</th></>}
          rows={ticketRows(tickets).map((t, i) => {
            const [hit, of] = String(t.legs).split(' of ').map(Number);
            return (
              <tr key={t.week}>
                <td><b>{t.week}</b></td>
                <td>{t.legs}</td>
                <td className="hide-m rate-cell"><RateBar rate={of ? hit / of : 0} i={i} /></td>
                <td className="hide-m">{payersByWeek[t.week] || '–'}</td>
                <td className="r">{t.slip == null ? <span className="muted">–</span> : fmtMoney(t.slip)}</td>
                <td className="r">{typeof t.paid === 'number' ? fmtMoney(t.paid) : <span className="muted">{t.paid}</span>}</td>
              </tr>);
          })} /></div>
        <StakeReturnChart tickets={tickets} />
      </Section>

      <SelectionCharts legs={weeklyLegs(weeks, graded)} me={me} />
    </Page>
  );
}
