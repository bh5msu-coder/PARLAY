'use client';
import Link from 'next/link';
import { useLeague, useReady } from './LeagueProvider';
import { Page } from './Topbar';
import { Lead, Section } from './Look';
import { ident, whoLabel } from '../lib/ident.mjs';
import { ThemeButtons } from './ThemeControl';
import { InstallCard } from './InstallPrompt';
import PushOptIn from './PushOptIn';

const LINKS = [
  { href: '/league', title: 'League', note: 'Champions, managers, rivalries' },
  { href: '/chat', title: 'Chat', note: 'Smack and the weekly tape' },
  { href: '/bets', title: 'Money', note: 'Stakes, payouts, near misses' },
  { href: '/pick', title: 'Pick form', note: 'Type a leg by hand' },
  { href: '/commissioner', title: 'Commissioner', note: 'Weeks, slips, nicknames' },
];

/** Profile, appearance, install, alerts, and the pages that used to be their own tabs. */
export default function MoreView() {
  const store = useLeague();
  const ready = useReady();
  const you = ready ? (store.state.config.you || '') : '';
  const chat = ready ? store.state.config.chat : '';
  return (
    <Page title="More" early>
      <Lead title="The rest of the league">
        <nav className="hub" aria-label="Rest of the league">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}><b>{l.title}</b><span>{l.note}</span></Link>
          ))}
          {chat ? <a href={chat} target="_blank" rel="noopener"><b>WhatsApp</b><span>The group chat</span></a> : null}
        </nav>
      </Lead>

      <Section title="This device">
        <div className="settings">
          <div>
            <label className="settings__h" htmlFor="more-who">Your name</label>
            <select id="more-who" value={you} onChange={(e) => store.setYou(e.target.value)}>
              <option value="">Select yourself</option>
              {ident.people.map((p) => <option key={p.id} value={p.name}>{whoLabel(p.name)}</option>)}
            </select>
            <p className="muted">Saved here only. It highlights your leg and your row.</p>
          </div>
          <div>
            <p className="settings__h">Theme</p>
            <ThemeButtons />
            <p className="muted">System follows the phone.</p>
          </div>
          <PushOptIn who={you} />
          <InstallCard />
        </div>
      </Section>
    </Page>
  );
}
