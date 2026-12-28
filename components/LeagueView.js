'use client';
import Fold from './Fold';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLeague, useReady } from './LeagueProvider';
import { Page } from './Topbar';
import { LoadFailed } from './ui';
import { fmtElo, fmtFinish, fmtMoney } from '../lib/format.mjs';
import { settleWeek } from '../lib/iou.mjs';
import { ident, RIVALRIES, seasonRows, whoLabel } from '../lib/ident.mjs';
import { calcSeasonElo } from '../lib/elo.mjs';
import SeasonChart from './SeasonChart';
import LegTracker from './LegTracker';
import NudgeButton from './NudgeButton';
import { missingPickers } from '../lib/nudge.mjs';
import LeagueTabs, { useTab } from './LeagueTabs';
import { KPI_LS, lsGet, lsSet, toast } from '../lib/clients.mjs';
import Achievements from './Achievements';
import { Lead, Section } from './Look';
import { titleHead } from '../lib/headlines.mjs';
import { gradingPending } from '../lib/load-status.mjs';
import { PLAYOFF_RACE } from '../lib/playoff-race.mjs';
import { ordinal } from '../lib/week-story.mjs';
import { weeklyLegs } from '../lib/stats.mjs';
import { heroFacts } from '../lib/hero.mjs';
import { parlaySeasonOver } from '../lib/parlay-season.mjs';
import { deriveTicket } from '../lib/model.mjs';
import { allTimeCareers, loreHeadlines, pfOutliers } from '../lib/lore-summary.mjs';

function fmtPct(p) { return p == null ? '–' : (p * 100).toFixed(1) + '%'; }

/** The top of the League page: this week's parlay, where it stands, who still owes, and the way in. */
function LeagueHero({ store }) {
  const { state } = store;
  const n = state.nfl && state.nfl.active;
  const week = (n && store.weekRecord(n)) || (state.weeks.length ? state.weeks[state.weeks.length - 1] : null);
  if (!week) return null;
  const g = state.graded[week.week];
  const f = heroFacts(g && g.summary, deriveTicket(week), whoLabel);
  const payers = store.weekPayers(week);
  const { shares } = settleWeek(week.week, week.stake || 10, payers, week.contributions || state.payments.filter((p) => p.week === week.week));
  const s = g && g.summary;
  const legs = g && g.graded ? g.graded : [];
  // Picks still coming in for this week: who has not saved one yet.
  const over = parlaySeasonOver(state.nfl);
  const pickWeek = state.pick && state.pick.week === week.week;
  const missing = f.wantsPicks && pickWeek && !legs.length
    ? missingPickers(ident.parlayRoster(), (state.pick.rows || []).map((p) => ({ who: ident.canonical(p.who) })))
    : [];
  const kick = state.nfl && state.nfl.active === week.week ? state.nfl.firstKickLabel || '' : '';
  return (
    <section className={'card hero hero--' + f.tone} aria-label={`Week ${week.week} parlay`}>
      <div className="hero__main">
        <span className="label">{`Week ${week.week} parlay`}</span>
        <h2 className="hero__state">{over && s && s.state === 'busted' ? `The last ticket busted at ${s.won} of ${s.total}` : f.label}</h2>
        {over ? null : <span className="hero__line">{f.line}</span>}
        {f.segments.length ? (
          <div className="hero__bar" role="img" aria-label={f.line}>{f.segments.map(([k, c]) => (
            <span key={k} className={'hero__seg hero__seg--' + k} style={{ flexGrow: c }} />))}</div>) : null}
      </div>
      <div className="hero__side">
        {shares.length && !over ? <span className="paychips">{shares.map((p) => <span key={p.who} className={'pill ' + (p.open ? 'pill--open' : 'pill--paid')}>{`${whoLabel(p.who)} · ${p.open ? fmtMoney(p.open) + ' open' : 'funded'}`}</span>)}</span> : null}
        <div className="hero__ctas">
          {f.wantsPicks ? <Link className="btn btn--cta" href="/pick">Make your pick</Link> : null}
          <Link className={'btn ' + (f.wantsPicks || over ? 'btn--secondary' : 'btn--primary')} href="/week">{over ? `Open Week ${week.week}` : 'Open this week'}</Link>
          <NudgeButton className="hero__nudge" week={week.week} missing={missing} kick={kick} />
        </div>
        {missing.length ? <span className="muted hero__missing">{`${ident.parlayRoster().length - missing.length} of ${ident.parlayRoster().length} picks in`}</span> : null}
      </div>
      {legs.length ? <div className="hero__track"><LegTracker graded={legs} you={state.config.you} updatedAt={(state.graded[week.week] || {}).fetchedAt} /></div> : null}
    </section>
  );
}

function HeroSkeleton() {
  return (
    <section className="card hero skel" aria-busy="true" aria-label="Loading this week">
      <div className="hero__main"><div className="skel__bar skel__bar--short" /><div className="skel__bar skel__bar--tall" /><div className="skel__bar" /></div>
    </section>
  );
}

function finClass(s) {
  return s.champion ? 'fin fin--gold' : s.rank <= 4 ? 'fin fin--good' : s.rank >= 11 ? 'fin fin--bad' : 'fin';
}

function OwnerCard({ name }) {
  const p = ident.person(name) || ident.people.find((x) => x.name === name);
  if (!p) return <p className="muted">No card</p>;
  const c = p.career || {};
  const titles = (c.titles || []).length ? (c.titles || []).join(', ') : 'no titles';
  const bits = [];
  if (p.abstain) bits.push('H-Bomb sat the ticket so Sundays can be football. Three rings still buy a seat.');
  if (p.firstYear) bits.push('New seat this year (took over for Zintak). No Holm League tape yet — he is writing it on the ticket.');
  if (!p.abstain && !p.firstYear && c.seasons) bits.push(`${c.seasons} seasons · ${c.wins}–${c.losses} · ${c.titles && c.titles.length ? c.titles.length + ' title' + (c.titles.length === 1 ? '' : 's') : 'still hunting a ring'}.`);
  return (
    <div className="ocard">
      <div className="ohead"><h3 className="ohead__n">{whoLabel(p.name)}</h3><span className="pill">{titles}</span></div>
      {(ident.override(p.name) || p.title) ? (
        <p className="oread onick"><span className="label">Goes by</span>{' '}<b>{ident.override(p.name) || p.title}</b>{ident.override(p.name) ? <span className="muted">{' · Commish’s call'}</span> : p.titleWhy ? <span className="muted">{' · ' + p.titleWhy}</span> : null}
          {(p.pastTitles || []).length ? <span className="muted">{' · Formerly ' + p.pastTitles.slice(0, 3).join(', ')}</span> : null}</p>) : null}
      {bits.length ? <p className="oread">{bits.join(' ')}</p> : null}
      {c.seasons ? (
        <div className="stats" style={{ margin: '12px 0' }}>
          <div className="stat"><span className="label">Avg finish</span><span className="stat__value">{fmtFinish(c.avgFinish)}</span></div>
          <div className="stat"><span className="label">Last place</span><span className="stat__value">{String(c.lastPlaceCount || 0)}</span></div>
          <div className="stat"><span className="label">Career PF</span><span className="stat__value">{c.pf ? Math.round(c.pf).toLocaleString('en-US') : '–'}</span></div>
        </div>) : null}
      {(c.history || []).length ? (
        <div>
          <div className="label" style={{ marginBottom: 6 }}>Finishes</div>
          <div className="finrow">{c.history.map((s) => <div key={s.season} className={finClass(s)}><div className="fin__y">{String(s.season)}</div><div className="fin__r">{String(s.rank)}</div></div>)}</div>
        </div>) : <p className="muted">No prior seasons on file.</p>}
    </div>
  );
}

function RivalriesCard() {
  return (
    <section className="card rivalries">
      <div className="card__head"><h2>Rivalries</h2><span className="sub">Public 2010–2025 tape · overlap ranks, not weekly H2H</span></div>
      <Fold className="rivalries__list">{RIVALRIES.map((r) => (
        <article key={r.title} className="rivalry">
          <div className="rivalry__pair">{r.pair}</div>
          <div className="rivalry__title">{r.title}</div>
          <p className="rivalry__why">{r.why}</p>
          <p className="rivalry__stat">{r.stat}</p>
          <div className="inline"><Link className="btn btn--ghost btn--sm" href={'/chat?a=' + r.a + '&b=' + r.b}>Needle them in Chat</Link></div>
        </article>))}</Fold>
    </section>
  );
}

function Meters({ rows, max, fmt }) {
  return rows.map((r) => (
    <div key={r.nick} className="meter">
      <div className="meter__lab">{r.nick}</div>
      <div className="meter__track"><div className="meter__fill" style={{ width: Math.max(4, Math.round((r.n != null ? r.n : r.pf) / max * 100)) + '%' }} /></div>
      <div className="meter__val">{fmt(r)}</div>
    </div>));
}

function LeagueTape() {
  const current = ident.people.filter((p) => p.career && p.career.seasons);
  const pfRows = current
    .map((p) => {
      const row = (p.career.history || []).find((s) => s.season === 2025);
      return row ? { nick: whoLabel(p.name), pf: row.pf, rank: row.rank } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.pf - a.pf);
  const maxPf = pfRows.length ? pfRows[0].pf : 1;
  const titleRows = current
    .map((p) => ({ nick: whoLabel(p.name), n: (p.career.titles || []).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n);
  const maxT = titleRows.length ? titleRows[0].n : 1;
  return (
    <div className="two">
      <section className="card">
        <div className="card__head"><h2>2025 PF</h2><span className="sub">Fantasy points for</span></div>
        <div className="card__body"><Meters rows={pfRows} max={maxPf} fmt={(r) => r.pf.toFixed(1)} /></div>
      </section>
      <section className="card">
        <div className="card__head"><h2>Titles, current 12</h2><span className="sub">Championships 2010–2025</span></div>
        <div className="card__body"><Meters rows={titleRows} max={maxT} fmt={(r) => String(r.n)} /></div>
      </section>
    </div>
  );
}

export function SeasonElo({ selected, onSelect }) {
  const elo = calcSeasonElo(ident.people);
  if (!elo.now.length) return <section className="card"><LoadFailed what="Season results" /></section>;
  const noSeason = ident.people.filter((p) => !seasonRows(p).length);
  return (
    <section className="card">
      <div className="card__head"><h2>Season by season</h2><span className="sub">Finish and Elo · start 1500</span></div>
      <div className="card__body elo-body">
        <div className="elo-body__chart">
          <div className="picker hide-m">{elo.now.map((r) => (
            <button key={r.id} className={'chip' + (r.name === selected ? ' on' : '')} type="button" onClick={() => onSelect(r.name)}>{whoLabel(r.name)}</button>))}</div>
          <SeasonChart elo={elo} selected={selected} onSelect={onSelect} />
        </div>
        <div className="tablewrap"><table>
          <thead><tr><th>#</th><th>Manager</th><th className="r">Elo</th><th className="r hide-m">Seasons</th><th className="r">Peak</th><th className="r">Low</th></tr></thead>
          <tbody>{elo.now.map((r, i) => (
            <tr key={r.id} className={r.name === selected ? 'me' : ''} onClick={() => onSelect(r.name)}>
              <td className="rank">{String(i + 1)}</td><td><b>{whoLabel(r.name)}</b></td><td className="r num">{fmtElo(r.rating)}</td>
              <td className="r num hide-m">{String(r.seasons) + (r.gaps.length ? ' · gap ' + r.gaps.join(', ') : '')}</td>
              <td className="r num">{fmtElo(r.peak)}</td><td className="r num">{fmtElo(r.low)}</td>
            </tr>))}</tbody>
        </table></div>
        {noSeason.length ? <p className="muted elo-body__note">{noSeason.map((p) => whoLabel(p.name)).join(', ') + ': no season finishes yet, so no Elo.'}</p> : null}
      </div>
    </section>
  );
}

function KpiIdeas() {
  const [ideas, setIdeas] = useState([]);
  const [name, setName] = useState('');
  const [def, setDef] = useState('');
  useEffect(() => { setIdeas(lsGet(KPI_LS, [])); }, []);
  const save = () => {
    const n = name.trim();
    const d = def.trim();
    if (!n || !d) { toast('Need a name and a definition'); return; }
    const next = lsGet(KPI_LS, []).concat([{ name: n, def: d, at: Date.now() }]);
    lsSet(KPI_LS, next);
    toast('KPI idea saved on this device');
    setIdeas(next); setName(''); setDef('');
  };
  return (
    <details className="card kpi-ideas">
      <summary className="card__head"><h2>Propose a KPI</h2><span className="sub">Saved on this device</span></summary>
      <div className="card__body form">
        <div className="field"><label htmlFor="kpi-name">Name</label><input id="kpi-name" type="text" placeholder="Title rate, playoff conversion…" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field"><label htmlFor="kpi-def">Definition</label><textarea id="kpi-def" placeholder="What you would count, over which seasons" value={def} onChange={(e) => setDef(e.target.value)} /></div>
        <button className="btn btn--secondary" type="button" onClick={save}>Save idea</button>
        {ideas.length ? (
          <div className="tablewrap"><table>
            <thead><tr><th>Idea</th><th>Definition</th></tr></thead>
            <tbody>{ideas.map((x, i) => <tr key={i}><td>{x.name}</td><td>{x.def}</td></tr>)}</tbody>
          </table></div>
        ) : null}
      </div>
    </details>
  );
}

/** Every owner since 2010. The current managers show first; former owners wait behind a button. */
function AllManagers({ lore, departedTitles, you }) {
  const [allRows, setAllRows] = useState(false);
  const all = allTimeCareers(lore);
  const former = all.filter((c) => !c.current).length;
  const shown = allRows ? all : all.filter((c) => c.current);
  return (
    <section className="card">
      <div className="card__head"><h2>Every manager, all time</h2><span className="sub">{`${all.length} owners since 2010 · ${departedTitles} titles went to owners who left`}</span></div>
      <div className="tablewrap"><table>
        <thead><tr><th>Manager</th><th className="r hide-m">Years</th><th className="r">Titles</th><th className="r">W–L</th><th className="r hide-m">Win %</th><th className="r">Avg</th><th className="r hide-m">Best · worst</th><th className="r hide-m">Last</th></tr></thead>
        <tbody>{shown.map((c) => (
          <tr key={c.owner} className={c.owner === you ? 'me' : ''}>
            <td><div className="who-cell"><span style={{ fontWeight: 600 }}>{c.current ? whoLabel(c.owner) : c.owner}</span>{c.current ? null : <span className="pills"><span className="pill">Former</span></span>}</div></td>
            <td className="r num hide-m">{c.first === c.last ? String(c.first) : `${c.first}–${c.last}`}</td>
            <td className="r num" style={{ whiteSpace: 'nowrap' }}>{String(c.titleCount || 0)}{c.titleCount ? <span className="muted hide-m">{` (${c.titles.join(', ')})`}</span> : null}</td>
            <td className="r num" style={{ whiteSpace: 'nowrap' }}>{`${c.wins}–${c.losses}`}</td>
            <td className="r num hide-m">{fmtPct(c.winPct)}</td>
            <td className="r num">{fmtFinish(c.avgFinish)}</td>
            <td className="r num hide-m">{`${c.bestFinish} · ${c.worstFinish}`}</td>
            <td className="r num hide-m">{String(c.lastPlaceCount || 0)}</td>
          </tr>))}</tbody>
      </table></div>
      {former ? <div className="card__body"><button className="btn btn--ghost btn--sm" type="button" onClick={() => setAllRows(!allRows)}>{allRows ? 'Current managers only' : `Show all ${all.length}, with ${former} former`}</button></div> : null}
    </section>
  );
}

export default function LeagueView() {
  // Lore is loaded by the root layout, so every tab except the live hero paints from the server.
  const store = useLeague();
  const { state } = store;
  const ready = useReady();
  const [tab, setTab] = useTab();
  const lore = ident.lore;
  const title = 'League';
  const sub = lore ? `${lore.span} · ${lore.seasonCount} seasons` : 'Career records and championships';
  if (!lore) return <Page title={title} sub={sub}>{ready ? <div className="card"><LoadFailed what="League history" /></div> : null}</Page>;
  const k = lore.kpis || {};
  const h = loreHeadlines(lore);
  const you = ready ? state.config.you : '';
  // Current nicknames arrive with the store; until then the headline waits instead of showing an old one.
  const named = ready || !!state.bootError;
  const selected = state.selectedOwner || you || ident.people[0].name;
  const select = (n) => { state.selectedOwner = n; store.emit(); };
  const me = you ? ident.canonical(you) : '';
  // While the store loads, the finished season is assumed, so the page opens on the champions and nothing jumps.
  const over = ready ? parlaySeasonOver(state.nfl) : true;
  const champions = (lore.champions || []).slice().sort((a, b) => a.year - b.year);
  const waiting = !champions.some((c) => c.year === PLAYOFF_RACE.season);
  const records = [
    k.mostTitles && ['Most titles', k.mostTitles.owner, `${k.mostTitles.count} championships`],
    ...h.backToBack.map((x) => ['Back to back', x.owner, `${x.years[0]} and ${x.years[1]}`]),
    h.bestWinPct && ['Best win rate', h.bestWinPct.owner, `${fmtPct(h.bestWinPct.pct)}, ${h.bestWinPct.wins}–${h.bestWinPct.losses}, among ${h.minSeasons} or more seasons`],
    h.bestAvgFinish && ['Best average finish', h.bestAvgFinish.owner, `${fmtFinish(h.bestAvgFinish.avgFinish)} over ${h.bestAvgFinish.seasons} seasons`],
    h.careerPf && ['Most career points', h.careerPf.owner, `${Math.round(h.careerPf.pf).toLocaleString('en-US')} in ${h.careerPf.seasons} seasons`],
    h.bestSeason && ['Best season', h.bestSeason.owner, `${h.bestSeason.pf.toLocaleString('en-US')} points in ${h.bestSeason.season}, ${h.bestSeason.rank === 1 ? 'and won the title' : 'and finished ' + ordinal(h.bestSeason.rank)}`],
    k.pfMonster2025 && ['Most points in 2025', k.pfMonster2025.owner, `${k.pfMonster2025.pf.toLocaleString('en-US')} points`],
    k.longestDrought && ['Longest drought', k.longestDrought.owner, `${k.longestDrought.seasons} seasons, 0 rings`],
    k.mostLastPlaces && ['Most last places', k.mostLastPlaces.owner, `${k.mostLastPlaces.count} toilet bowls`],
  ].filter(Boolean);
  const table = ident.people.slice().sort((a, b) => (a.career && a.career.avgFinish || 99) - (b.career && b.career.avgFinish || 99) || a.name.localeCompare(b.name));
  const valueRows = (list, cls) => (list || []).slice(0, 6).map((v, i) => (
    <tr key={i}><td className="num">{String(v.season)}</td><td>{whoLabel(v.owner)}</td><td>{v.player}</td><td className="r num">{'$' + v.price}</td><td className={'r num ' + cls}>{String(v.ppd)}</td></tr>));
  const panel = (id, children) => (tab === id ? (
    <div className="lpanel" role="tabpanel" id={'lpanel-' + id} aria-labelledby={'ltab-' + id} key={id}>{children}</div>) : null);

  return (
    <Page title={title} sub={sub} early>
      {over ? null : ready ? <LeagueHero store={store} /> : <HeroSkeleton />}
      <LeagueTabs tab={tab} onChange={setTab} />

      {panel('overview', <>
      <Lead settling={!named} title={titleHead(champions, whoLabel)} line={`${lore.seasonCount} seasons since ${champions[0] ? champions[0].year : 2010}. ${h.departedTitles} of the titles went to owners who left.`}>
        <ol className="champs" aria-label="Champions by year, newest first">
          {waiting ? <li><span>{PLAYOFF_RACE.season}</span><b className="is-dim">{`After Week ${PLAYOFF_RACE.weeks[PLAYOFF_RACE.weeks.length - 1]}`}</b></li> : null}
          {champions.slice().reverse().map((c) => <li key={c.year}><span>{c.year}</span><b className={c.owner === me ? 'is-me' : undefined}>{whoLabel(c.owner)}</b></li>)}
        </ol>
      </Lead>
      <Section title="Records">
        <div className="hstand"><div className="tablewrap"><table aria-label="League records">
          <thead><tr><th>Record</th><th>Holder</th><th className="hide-m">Detail</th></tr></thead>
          <tbody>{records.map(([label, owner, note]) => (
            <tr key={label + note} className={owner === me ? 'me' : ''}><td className="muted">{label}</td><td><b className="bigname">{whoLabel(owner)}</b><span className="only-phone muted">{note}</span></td><td className="hide-m">{note}</td></tr>))}</tbody>
        </table></div></div>
      </Section>
      {over && ready ? <LeagueHero store={store} /> : null}
      </>)}

      {panel('managers', <>
      <div className="two two--managers">
      <section className="card">
        <div className="card__head"><h2>The table</h2><span className="sub">Tap a name</span></div>
        <div className="tablewrap"><table>
          <thead><tr><th>#</th><th>Manager</th><th className="r hide-m">Yrs</th><th className="r">Titles</th><th className="r">Avg finish</th><th className="r hide-m">Last place</th><th className="r hide-m">W–L</th></tr></thead>
          <tbody>{table.map((p, i) => {
            const c = p.career || {};
            const badges = [];
            if (p.abstain) badges.push(<span key="sit" className="pill">H-Bomb sits</span>);
            if (p.firstYear) badges.push(<span key="first" className="pill">First year</span>);
            return (
              <tr key={p.id} className={p.name === you ? 'me' : ''} onClick={() => select(p.name)}>
                <td className="rank">{String(i + 1)}</td>
                <td><div className="who-cell"><span style={{ fontWeight: 600 }}>{whoLabel(p.name)}</span>{badges.length ? <span className="pills">{badges}</span> : null}</div></td>
                <td className="r num hide-m">{String(c.seasons || 0)}</td>
                <td className="r num">{String(c.titles ? c.titles.length : 0)}</td>
                <td className="r num">{fmtFinish(c.avgFinish)}</td>
                <td className="r num hide-m">{String(c.lastPlaceCount || 0)}</td>
                <td className="r num hide-m">{`${c.wins || 0}–${c.losses || 0}`}</td>
              </tr>);
          })}</tbody>
        </table></div>
      </section>

      <section className="card">
        <div className="card__head"><h2>Owner card</h2></div>
        <div className="card__body">
          <div className="picker">{ident.people.map((p) => (
            <button key={p.id} className={'chip' + (p.name === selected ? ' on' : '')} type="button" onClick={() => select(p.name)}>{whoLabel(p.name)}</button>))}</div>
          <OwnerCard name={selected} />
        </div>
      </section>
      </div>
      <AllManagers lore={lore} departedTitles={h.departedTitles} you={you} />
      </>)}

      {panel('history', <>
      <SeasonElo selected={selected} onSelect={select} />
      <RivalriesCard />
      <LeagueTape />

      <section className="card">
        <div className="card__head"><h2>Seasons that broke the scale</h2><span className="sub">PF vs that year’s average</span></div>
        <Fold><div className="tablewrap"><table>
          <thead><tr><th>Yr</th><th>Manager</th><th className="hide-m">Team</th><th className="r">PF</th><th className="r">z</th><th className="r">Finish</th></tr></thead>
          <tbody>{pfOutliers(lore).map((o) => (
            <tr key={o.season + o.owner}>
              <td className="num">{String(o.season)}</td>
              <td>{ident.person(o.owner) ? whoLabel(o.owner) : o.owner}</td>
              <td className="hide-m">{o.team}</td>
              <td className="r num">{String(o.pf)}</td>
              <td className={'r num ' + (o.z > 0 ? 'pos' : 'neg')}>{(o.z > 0 ? '+' : '') + o.z.toFixed(2)}</td>
              <td className="r num">{o.champ ? 'Champ' : String(o.rank)}</td>
            </tr>))}</tbody>
        </table></div></Fold>
      </section>

      <div className="two">
        <section className="card">
          <div className="card__head"><h2>Best money ever spent</h2><span className="sub">$20+ auction · pts per $</span></div>
          <Fold max={260}><div className="tablewrap"><table><thead><tr><th>Yr</th><th>Owner</th><th>Player</th><th className="r">$</th><th className="r">Pts/$</th></tr></thead><tbody>{valueRows(lore.bestValues, 'pos')}</tbody></table></div></Fold>
        </section>
        <section className="card">
          <div className="card__head"><h2>Money on fire</h2><span className="sub">$20+ auction · pts per $</span></div>
          <Fold max={260}><div className="tablewrap"><table><thead><tr><th>Yr</th><th>Owner</th><th>Player</th><th className="r">$</th><th className="r">Pts/$</th></tr></thead><tbody>{valueRows(lore.worstValues, 'neg')}</tbody></table></div></Fold>
        </section>
      </div>

      </>)}

      {panel('parlay', <>
      {ready && !gradingPending(state) ? (
        <Achievements legs={weeklyLegs(state.weeks, state.graded)} source="league database" />) : <section className="card skel" aria-busy="true"><div className="skel__bar" /><div className="skel__bar skel__bar--short" /></section>}
      <div className="inline lpanel__links">
        <Link className="btn btn--cta" href="/pick">Make your pick</Link>
        <Link className="btn btn--secondary" href="/week">This week</Link>
        <Link className="btn btn--secondary" href="/standings">Parlay standings</Link>
      </div>
      <KpiIdeas />
      </>)}
    </Page>
  );
}
