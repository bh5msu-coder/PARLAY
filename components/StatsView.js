'use client';
import { useEffect, useState } from 'react';
import { useLeague, useReady } from './LeagueProvider';
import { Page } from './Topbar';
import { PageSkeleton } from './Skeletons';
import { glide, Lead } from './Look';
import Achievements from './Achievements';
import { SeasonElo } from './LeagueView';
import { ParlayExtras } from './StandingsView';
import { calcSeasonElo } from '../lib/elo.mjs';
import { fmtElo } from '../lib/format.mjs';
import { ident, whoLabel } from '../lib/ident.mjs';
import { gradingPending } from '../lib/load-status.mjs';
import { weeklyLegs } from '../lib/stats.mjs';
import { ordinal } from '../lib/week-story.mjs';

const SEGS = [
  { id: 'awards', label: 'Awards' },
  { id: 'elo', label: 'Elo' },
  { id: 'fun', label: 'Fun' },
];

/** Awards, Elo and the fun tables. One segment at a time so the phone stays simple. */
export default function StatsView() {
  const store = useLeague();
  const ready = useReady();
  const { state } = store;
  const [seg, setSeg] = useState('awards');
  useEffect(() => {
    const h = (window.location.hash || '').slice(1);
    if (SEGS.some((s) => s.id === h)) setSeg(h);
  }, []);
  const you = ready ? (state.config.you || '') : '';
  const me = you ? ident.canonical(you) : '';
  const selected = state.selectedOwner || you || (ident.people[0] && ident.people[0].name) || '';
  const select = (n) => { state.selectedOwner = n; store.emit(); };
  const choose = (id) => {
    setSeg(id);
    try { window.history.replaceState(null, '', id === 'awards' ? '/stats' : '/stats#' + id); } catch (e) { /* ignore */ }
  };
  const graded = ready && !gradingPending(state);
  const elo = seg === 'elo' ? calcSeasonElo(ident.people) : null;
  const place = elo ? elo.now.findIndex((r) => r.name === me) : -1;

  return (
    <Page title="Stats" sub="Awards, Elo and the odd ones" early skeleton="stats">
      <div className="tabs tabs--glide" style={glide(SEGS.findIndex((s) => s.id === seg), SEGS.length)} role="tablist" aria-label="Stats">
        {SEGS.map((s) => (
          <button key={s.id} type="button" className="tab" role="tab" aria-selected={seg === s.id} onClick={() => choose(s.id)}>{s.label}</button>
        ))}
      </div>

      {seg === 'awards' ? (graded ? <Achievements lead legs={weeklyLegs(state.weeks, state.graded)} source="league database" /> : <PageSkeleton kind="stats" label="Loading awards" />) : null}

      {seg === 'elo' ? (
        <>
          {elo.now.length ? <Lead settling={!ready && !state.bootError} title={`${whoLabel(elo.now[0].name)} leads ${elo.years.length} seasons of Elo`} line="Everyone starts at 1500 and moves with where they finish each season." you={place >= 0 ? `${whoLabel(me)} is ${ordinal(place + 1)} at ${fmtElo(elo.now[place].rating)}.` : ''} /> : null}
          <SeasonElo selected={selected} onSelect={select} />
        </>) : null}

      {seg === 'fun' ? (graded ? <ParlayExtras weeks={state.weeks} graded={state.graded} /> : <PageSkeleton kind="stats" label="Loading fun stats" />) : null}
    </Page>
  );
}
