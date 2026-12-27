'use client';
import Link from 'next/link';
import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { HOME_PATH, ROUTES, routeFor, tabFor, useHydrated, useLeague } from './LeagueProvider';
import { PageSkeleton } from './Skeletons';
import { ident } from '../lib/ident.mjs';
import { THEME_CHOICES } from '../lib/theme.mjs';
import { useThemeChoice } from './ThemeControl';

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
      <span className="youpick__label">You</span>
      <select aria-label="Who are you" value={you} onChange={(e) => store.setYou(e.target.value)}>
        <option value="">Pick yourself</option>
        {ident.people.map((p) => <option key={p.id} value={p.name}>{p.nick || p.name}</option>)}
      </select>
    </label>
  );
}

/** Page header, Classic Banner (Canva option A): shield and the league wordmark, the nav (League, Chat,
 *  Parlay menu, Commissioner, theme), then the page title over a gold rule with its subtitle. */
export default function Topbar({ title, sub, home }) {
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
  const lore = ident.lore;
  const est = lore && lore.champions && lore.champions.length ? lore.champions[0].year : null;
  const eyebrow = [est ? 'Est. ' + est : '', lore ? `${lore.seasonCount} seasons` : ''].filter(Boolean).join(' · ');
  return (
    <header className="topbar">
      <div className="masthead">
        <Link className="lockup" href={HOME_PATH} aria-label="Our Holm League home">
          <LockupMark />
          <span className="lockup__type">
            {eyebrow ? <span className="lockup__eyebrow">{eyebrow}</span> : null}
            <span className="lockup__name">{(hydrated && state.config.leagueName) || 'Our Holm League'}</span>
          </span>
        </Link>
        <div className="tools">
          <nav className="desknav" aria-label="Sections">
            {ROUTES.filter((r) => r.group === 'tab').map((r) => (
              <Link key={r.path} className="navlink" href={r.path} aria-current={r.route === current ? 'page' : undefined}>{r.label}</Link>
            ))}
          </nav>
          {hydrated && state.config.chat ? <a className="navlink navlink--wa" href={state.config.chat} target="_blank" rel="noopener">WhatsApp</a> : null}
          {ready ? <YouPicker /> : null}
          <ThemeMenu />
        </div>
      </div>
      {/* On League the wordmark already says it, and the home page opens with its own headline, so there the page title is
          kept for screen readers only. */}
      <div className={'titles' + (route === 'league' ? ' titles--home' : home ? ' titles--bare' : '')}>
        <h1 className={route === 'league' || home ? 'sr-only' : undefined}>{title || 'Our Holm League'}</h1>
        <span className="sub" aria-live="polite">{subText}</span>
      </div>
    </header>
  );
}

/** Wraps a page: renders the Topbar and, once data is loaded, the page body. */
/** `home`: the navy home page look (last section of globals.css) and no visible page title.
 *  `early`: the page can paint before the store boots (League renders its lore from the server).
 *  `skeleton`: which placeholder layout to show until then (see Skeletons.js). */
export function Page({ title, sub, children, early, skeleton, home }) {
  const { state } = useLeague();
  const hydrated = useHydrated();
  return (
    <>
      <Topbar title={title} sub={sub} home={home} />
      <main id="view" className={home ? 'home' : undefined}>{(hydrated && state.ready) || early ? children : <PageSkeleton kind={skeleton} label={'Loading ' + (title || 'the page')} />}</main>
    </>
  );
}
