'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { HOME_PATH, ROUTES, routeFor, tabFor, useHydrated, useLeague } from './LeagueProvider';
import { PageSkeleton } from './Skeletons';
import { ident, whoLabel } from '../lib/ident.mjs';
import { THEME_CHOICES } from '../lib/theme.mjs';
import { useThemeChoice } from './ThemeControl';
import { Field } from './Look';

/** The league emblem: the Our Holm League shield from the Canva logo set. */
function LockupMark() {
  return <img className="lockup__mark" src="/emblem-128.png" srcSet="/emblem-128.png 1x, /emblem-256.png 2x" width="64" height="64" alt="" aria-hidden="true" />;
}

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z" />
    </svg>
  );
}

function AutoIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M12 3.8a8.2 8.2 0 0 1 0 16.4z" fill="currentColor" />
    </svg>
  );
}

/** Theme menu: System (follow the phone), Light or Dark. The icon shows the current choice. */
function ThemeMenu() {
  const ref = useRef(null);
  const [choice, pickTheme] = useThemeChoice();
  const pick = (c) => {
    pickTheme(c);
    if (ref.current) ref.current.open = false;
  };
  const label = 'Theme: ' + (THEME_CHOICES.find((t) => t.value === choice) || THEME_CHOICES[2]).label;
  return (
    <details ref={ref} className="more more--theme">
      <summary className="iconbtn" aria-label={label} title={label}>{choice === 'system' ? <AutoIcon /> : choice === 'light' ? <SunIcon /> : <MoonIcon />}</summary>
      <div className="more__list" role="menu" aria-label="Theme">
        {THEME_CHOICES.map((t) => (
          <button key={t.value} type="button" role="menuitemradio" aria-checked={choice === t.value} onClick={() => pick(t.value)}>
            {t.value === 'system' ? <AutoIcon /> : t.value === 'light' ? <SunIcon /> : <MoonIcon />}<span>{t.label}</span>
          </button>
        ))}
      </div>
    </details>
  );
}

/** Who is using this phone. Remembered in this browser only; highlights your leg and rows across the site. */
function YouPicker() {
  const store = useLeague();
  const you = store.state.config.you || '';
  const nick = you ? ident.nick(you) || you : '';
  return (
    <label className="youpick" title={nick ? `You: ${nick}` : 'Who are you?'}>
      <span className="youpick__badge" aria-hidden="true">{nick ? nick.charAt(0).toUpperCase() : '?'}</span>
      <span className="youpick__label">You are</span>
      <select aria-label="Who are you" value={you} onChange={(e) => store.setYou(e.target.value)}>
        <option value="">Pick yourself</option>
        {ident.people.map((p) => <option key={p.id} value={p.name}>{whoLabel(p.name)}</option>)}
      </select>
    </label>
  );
}

/** Page header: the shield, the sections, who you are and the theme. Every public page opens with its own headline, so the
 *  page title is kept for screen readers; the commissioner's pages show it. */
export default function Topbar({ title, sub }) {
  const { state } = useLeague();
  const hydrated = useHydrated();
  const ready = hydrated && state.ready;
  const route = routeFor(usePathname() || HOME_PATH);
  const current = tabFor(route);
  const clock = state.nfl;
  const clockBit = clock
    ? `NFL Week ${clock.active}${clock.firstKick && Date.parse(clock.firstKick) <= Date.now() ? '' : clock.wednesday ? ' · Wednesday kickoff' : clock.firstKickLabel ? ' · ' + clock.firstKickLabel : ''}`
    : '';
  const subText = (hydrated && state.bootError) ? 'The league data didn\u2019t load' : (ready ? [sub || '', clockBit].filter(Boolean).join(' · ') : 'Loading the league\u2026');
  return (
    <header className="topbar">
      <div className="masthead">
        <Link className="lockup" href={HOME_PATH} aria-label={`${(hydrated && state.config.leagueName) || 'Our Holm League'} home`}><LockupMark /></Link>
        <nav className="desknav" aria-label="Sections">
          {ROUTES.filter((r) => r.group === 'tab').map((r) => (
            <Link key={r.path} className="navlink" href={r.path} aria-current={r.route === current ? 'page' : undefined}>{r.label}</Link>
          ))}
        </nav>
        <div className="tools">
          {hydrated && state.config.chat ? <a className="navlink navlink--wa" href={state.config.chat} target="_blank" rel="noopener">WhatsApp</a> : null}
          {ready ? <YouPicker /> : null}
          <ThemeMenu />
        </div>
      </div>
      <div className="titles">
        <h1 className={route === 'admin' ? undefined : 'sr-only'}>{title || 'Our Holm League'}</h1>
        <span className="sub" aria-live="polite">{subText}</span>
      </div>
    </header>
  );
}

// Weeks and picks keep boxes around their forms and boards. The other pages are open: headings and tables, no boxes.
const BOXED = ['week', 'pick'];

/** Wraps a page: renders the Topbar and, once data is loaded, the page body.
 *  `early`: the page can paint before the store boots (League renders its lore from the server).
 *  `wait`: the page's own numbers are still loading, so keep the placeholder.
 *  `skeleton`: which placeholder layout to show until then (see Skeletons.js). */
export function Page({ title, sub, children, early, wait, skeleton }) {
  const { state } = useLeague();
  const hydrated = useHydrated();
  const route = routeFor(usePathname() || HOME_PATH);
  const cls = BOXED.includes(route) ? 'home' : route === 'admin' ? 'home open commish' : 'home open';
  return (
    <>
      <Field />
      <Topbar title={title} sub={sub} />
      <main id="view" className={cls}>{((hydrated && state.ready) || early) && !wait ? children : <PageSkeleton kind={skeleton} label={'Loading ' + (title || 'the page')} />}</main>
    </>
  );
}
