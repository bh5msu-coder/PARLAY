---
name: design-polish
description: "Visual UI design and polish rules: typography and text layout, color and 60-30-10 balance, buttons/forms/empty states, spacing and shadows, landing-page hero fixes, backgrounds and texture, UX laws, and precise design vocabulary. Use when designing, building, restyling, or reviewing any web/app interface, landing page, or dashboard so it avoids generic AI-looking design. For animation and micro-interactions use motion-design; for tab bars and named app components use mobile-app-ui."
---

# Design Polish

Apply these rules whenever designing, building, restyling, or reviewing UI. They exist to keep the result from looking generic or AI-generated.

## Typography & text layout

- Left-align long paragraphs; never center body copy.
- Keep body text at regular weight. Reserve bold for emphasis — if
  everything is bold, nothing stands out.
- Headlines get tighter line-height than body text.
- Write labels in sentence case, not Title Case.
- When aligning mixed text sizes on one line, align on the baseline,
  not the center.
- In tables, right-align numbers so digits line up in columns.
- When stacking text elements, base the gap on the smaller text's
  height/line-height.
- Give headings more space above them than below them, so they group
  with the content they introduce.

## Color

- Avoid pure neutral gray — tint grays slightly blue so they don't
  look dull.
- On colored backgrounds, tint the text toward the background hue
  instead of using pure black.
- Keep the same hue across every shade/tint of a color in a scale.
- In dark mode, desaturate / tone down brand colors so they don't
  vibrate against dark surfaces.


Color balance (60-30-10):

- **60% neutral** background, **30% secondary** (cards, sidebar),
  **10% accent** — reserved for the one primary action per screen.
- A third color at equal weight to the other two makes a screen look
  cheap: shrink it to the 10% accent role or drop it.
- **Count your accent**: if the primary color appears on more than
  ~3 elements per screen, nothing stands out anymore.
- **Tint your grays**: mix ~4% of the accent hue into neutrals so the
  screen reads warm or cool on purpose (see tinted neutrals above).
- **Blur test**: blur the screen — you should see three flat zones in
  roughly 60/30/10 proportion, not confetti.


Dark mode elevation:

- Dark mode is not light mode flipped. In dark mode, what's in front
  is lighter: background darkest, cards lighter, pop-ups/sheets
  lightest — higher elements sit closer to the metaphorical light
  source (Apple's layering).

## Buttons, forms & actions

- Button text should be roughly half the button's height.
- Label buttons with what they actually do ("Save changes",
  "Delete account") — never a generic "Submit".
- Keep destructive actions (e.g. Delete) physically far from primary
  actions (e.g. Save) to prevent misclicks.
- Don't rely on placeholders as labels — they vanish on typing.
  Put a persistent label above each field.
- Every empty state gets a call to action, not just a message.
- On landing pages, make the primary CTA much larger than a normal
  in-app button.

## Spacing & polish

- Use more horizontal padding than vertical padding in containers,
  cards, and buttons.
- Don't use one big drop shadow (looks fake). Layer several small,
  subtle shadows instead.

## Landing page / hero section

- Delete eyebrow/kicker text above the headline if it just repeats
  what the headline already says.
- Don't put a border around everything — remove unnecessary hairline
  dividers; they make the page feel boxed in.
- No pulsing green "live" dots. They're an AI-generated-design tell.
- Fix visual hierarchy so something clearly stands out first; make
  the CTA the most prominent element in the hero.
- Don't let the hero feel cramped: open up line-height (leading) and
  spacing so components can breathe.
- Replace generic flat gradients with more elegant ones, and add
  subtle grain/texture so smooth gradients don't look flat and digital.
- Animate data/numbers (count-ups, chart draws) instead of showing
  static figures — motion makes the product feel alive.
- Stagger component entrance animations on the headline/hero rather
  than everything appearing at once.
- Give the hero depth: a subtle 3D parallax effect that responds to
  cursor movement.

## UX laws

- Fitts's law: make important targets bigger and closer — they're
  faster to hit.
- Hit areas can be larger than the visible element; pad click/tap
  targets beyond their visual bounds.
- Hick's law: more choices = slower decisions. Limit options per
  screen/step.
- Miller's law: people hold ~7 items in working memory — chunk
  information into small groups.
- Doherty threshold: respond to input within ~400ms or the UI feels
  slow; use optimistic updates/skeletons if needed.
- Postel's law: accept messy, varied user input; return clean,
  normalized output.
- Jakob's law: users expect your app to work like the apps they
  already use — follow established patterns over inventing new ones.


More UX laws (app-focused):

- **Von Restorff effect** — what looks different is what people
  remember; make the key element visually distinct.
- **Goal gradient effect** — people speed up near the finish; start
  progress bars slightly full so completion feels close.
- **Aesthetic-usability effect** — good-looking apps feel easier to
  use; design polish is functional, not decoration.
- **Peak-end rule** — people remember the best moment and the last
  one; make the end of onboarding/flows feel like a win.
- Practical twists: one main button per screen (Hick), primary button
  at the bottom in thumb reach (Fitts), show feedback the moment they
  tap (Doherty), split long forms into steps (Miller), don't reinvent
  the tab bar (Jakob).

## Design vocabulary

Name these precisely when specifying UI work:

- **Optical center** — the point that *looks* centered (slightly above
  true geometric center); center hero content/icons optically.
- **Tabular numbers** — fixed-width digits so numbers don't jitter or
  misalign in tables, timers, and counters (`font-variant-numeric:
  tabular-nums`).
- **Layout shift** — content jumping as things load; reserve space
  (aspect ratios, min-heights, skeletons) so it never happens.
- **Tracking** — letter-spacing; tighten large headlines, loosen
  small uppercase labels.
- **Optimistic update** — show the result immediately, sync in the
  background, roll back only on failure.
- **X-height** — height of lowercase letters; typefaces with a larger
  x-height read better at small sizes.
- **Touch target** — minimum ~44×44px hit area for tappable elements.
- **Leading** — line-height; ~1.5 for body text, tighter for headlines.
- **Origin-aware animation** — elements animate from where they were
  triggered (e.g. popovers scale from their trigger, not screen center).
- **OKLCH** — perceptually uniform color space; build color scales in
  OKLCH so steps look evenly spaced.
- **Widow** — a paragraph's lone last line stranded at the top of the
  next column/page (see also orphan, its first-line twin).
- **Orphan** — a paragraph's lone first line stranded at the bottom
  of a column/page.
- **Safe area** — inset region clear of notches/home indicators;
  respect `env(safe-area-inset-*)` on mobile.
- **Stagger** — children animate in sequence with small delays
  (30–60ms apart) instead of all at once.
- **Line length** — keep body text ~45–75 characters per line.
- **Affordance** — visual cues that something is interactive (buttons
  look pressable, links look clickable).
- **Combobox** — input + dropdown list with type-to-filter and
  keyboard navigation.
- **Interruptible animation** — animations that can be reversed/
  retargeted mid-flight without snapping (springs/transitions, not
  keyframe locks).
- **Progressive disclosure** — show the essentials first, reveal
  advanced options on demand.
- **Shared element transition** — an element morphs/moves from one
  view into its place in the next (e.g. thumbnail → detail hero).
- **Tinted neutral** — grays with a hint of hue (see Color section)
  so they look chosen, not default.
- **Skeleton screen** — gray placeholder shapes holding the layout
  while content loads.
- **Ease-out** — fast start, gentle stop; the default easing for
  anything entering the screen.
- **Empty state** — what a screen shows before any content exists;
  design it with a clear next action (see Buttons & forms).

## Backgrounds (make it less flat)

Flat solid fills read as generic/AI-made. Reach for a textured or
atmospheric background instead — name the treatment explicitly:

- **Felt texture** — soft fibrous matte surface.
- **Fluted glass** — vertical ribbed glass distortion over imagery.
- **Thermal gradients** — heat-map color ramps (infrared look).
- **Water ripples** — caustic/ripple light patterns.
- **Speckled graphite** — dark stone with fine light flecks.
- **Single-hue landscapes** — scenery rendered in one color family.
- **Blueprint grids** — technical drawing grid + linework.
- **Halftone** — dot-screen shading, print/comic feel.
- **Grainy gradients** — soft gradient + film grain overlay (also
  hides color banding).
- **Grass texture** — photographic/natural ground texture.
- **Dithered images** — photo reduced to a dot grid in a few flat
  colors, retro 1-bit feel.
- **Paper texture** — subtle fibrous off-white surface.
- **Contour lines** — topographic map lines.
- **Cloud sky** — photographic or painted sky.
- **Pixel mosaics** — image rebuilt from chunky pixel tiles.
- **Lens distortion** — warped/refracted edges, fisheye or glass.
- **Stippled gradients** — gradient built from scattered dots.
- **Square dot grids** — regular dot matrix pattern.
- **Blurred photos** — heavily blurred image as ambient color field.
- **Iridescent shapes** — holographic/oil-slick color shifts.
- **Impressionist paintings** — painterly brushstroke imagery.
- **ASCII & pixels** — image rendered as text characters/pixel art.

Rules of thumb: keep background contrast low where text sits, add
grain to gradients to prevent banding, and let the background support
the hierarchy — if it competes with the headline, dial it back.

## Navigation menus by name

Website nav patterns that don't read as AI-generated (Den Kravchu):

- **Pill morph** — the nav pill stretches/morphs into the open panel.
- **Circle reveal** — a frosted circle grows out of the burger button
  to become the menu.
- **Side drawer** — panel slides in from the side while the page dims.
- **Chamfered panel** — cut-corner panel; menu rows land one by one.
- **Curtain menu** — a full-screen curtain drops, then oversized
  links appear.
- **Search drop** — search/catalog panel drops in from the top.

## Website polish checklist

Small fixes that stop a site looking vibe-coded (Nathan Cole):

- Fewer alignment hairlines — don't box everything in borders.
- Add meta tags + a social preview (OG) image.
- Keep animations at or above ~24fps; jank reads as cheap.
- Keep all shades on the same hue (see Color).
- Never let button text wrap.
- Eased gradients, never linear ones with a hard stop.
- Slashed zeros in code/mono contexts so 0 ≠ O.
- Fade overlapping elements in as one group, not layer by layer.
- Let highlights/marker effects extend slightly past the text.
- Use the project's design system instead of inventing styles.
- Never remove the focus ring (accessibility + polish).
- Nothing scrolls sideways — kill horizontal overflow.
- No thin font weights on small text.
- Show urgency in words, not just red color.
- Use `svh` units so mobile pages don't jump as browser chrome
  shows/hides.
- Tint shadows on colored backgrounds (see Color).
- Hang quote marks outside the text block (hanging punctuation).

## App launch safety checklist

Not design, but ship-blocking basics vibe-coded apps miss (figures
from Charles Liu's reel; not legal advice — depends on jurisdiction):

- **Privacy policy** — missing one has drawn per-download penalties
  (California v. Delta, up to $2,500/download, 2012).
- **No API keys in the frontend** — a leaked public Gemini key ran up
  ~$15,400 before the billing alert (2026). Proxy calls server-side.
- **Texting consent** — TCPA: $500/text, $1,500 if willful.
- **Row-level security on** — open Supabase DBs have leaked whole
  datasets; CCPA claims up to ~$799/user after a breach.
- **Kids' data (COPPA)** — under-13 data needs parental consent;
  penalties up to ~$53k/violation (HyperBeard paid $150k).
- **Rate-limit SMS/2FA** — fake code requests cost Twitter a claimed
  $60M/year.
- **Self-host fonts** — loading Google Fonts from Google's servers
  cost a Munich site €100/visitor (2022).
- **Spending caps/alerts** — a DDoS on a free Netlify site produced a
  $104,500 bill (later waived). Cap usage on every cloud account.
- **Face scans (BIPA)** — Illinois: $1,000/person, $5,000 if reckless,
  without consent.
- **Chatbot liability** — Air Canada paid CA$812 after its chatbot
  invented a refund policy; you're bound by what your bot says.


Six ways vibe-coded apps get robbed (no hacking skills needed;
fixes are the standard ones):

- **$0 checkout** — price/amount trusted from the client. Compute
  prices server-side; verify payment webhooks before granting.
- **Instant admin** — role flag editable by the user (profile row,
  local storage). Enforce roles server-side / in RLS policies.
- **Leaked database** — RLS off or permissive policies. Default-deny
  RLS on every table; test with a second account.
- **Free Pro** — plan/entitlement checked only in the UI. Check
  entitlements on the server for every paid feature.
- **Spam cannon** — unauthenticated/unthrottled email or SMS endpoint.
  Auth + rate limits + quotas on anything that sends.
- **Delete anything** — delete/update endpoints that don't verify
  ownership. Scope every mutation to the owner (RLS `auth.uid()`).

## Pre-ship polish notes

Final pass before shipping (Den Kravchu):

- Nudge play icons right so they look optically centered.
- One corner-radius scale across the whole UI — no random radii.
- Every shadow shares the same light source/direction.
- Align buttons by their text baseline, not their boxes.
- Cut type down to three font sizes.
- Keep labels tight to their fields (proximity = grouping).
- Crop grid images to one consistent ratio.
- Soft dark gray instead of pure black in dark mode.
- Design the empty state (don't ship a blank screen).
- Avatar fallback: initials when the image breaks/missing.

## Perceived performance

Fast apps feel fast — most noticed speed is design, not servers
(Motion Ui Interface):

- **Optimistic UI** — show the result instantly (like tapped, item
  saved) before the server replies; roll back only on failure.
- **Skeleton screens** — show the content's shape before it loads.
- **Blurry preview** — tiny (~1 KB) placeholder image first so the
  box is never empty; swap in the full image when ready.
- **Cheating progress bar** — slow start, fast finish; same total
  time feels shorter.
- **Early upload / prefetch** — start the work before they ask
  (upload while they type the caption, prefetch the likely next page).
- **Show the work** — narrate progress ("checking 412 sites") instead
  of a bare spinner.

## Spacing system

Random gaps (13px here, 15px there) read as cheap (Design Motion):

- **One scale** — every gap from 4/8/16/24/32/48; no 13s, no 15s.
- **Space groups** — inside a group smaller than between groups
  (8px label-to-field, 32px between sections); the eye sees groups
  with no dividers.
- **Three values per screen** — tight / default / airy (e.g. 8/16/32);
  every extra invented gap looks like a mistake.
- **Padding follows type** — 16px label gets 8–12px padding; 48px
  title gets ~32px of air.
- **8px grid check** — overlay the grid; every edge lands on a line.

## Graphic design fixes

Diagnose-then-fix pairs for posters/branding (A.Song Studio):

- Doesn't stand out → exaggerate the scale of the hero element.
- Looks dull → pick a brighter color.
- Feels plain → add visual elements (texture, shapes, illustration).
- Looks washed out → add contrast.

## Before finishing

- [ ] Body copy left-aligned, regular weight, 45-75 chars/line, sentence-case labels
- [ ] Blur test passes: roughly 60/30/10, accent on ~3 elements or fewer, grays tinted
- [ ] Buttons say what they do; destructive actions far from primary ones; labels persist above fields
- [ ] No boxed-in hairlines everywhere, no pulsing green live dots, hierarchy has one clear first read
- [ ] Background has texture/grain where it would otherwise be flat; text contrast still holds
- [ ] Tap targets ~44px, choices limited per screen, no layout shift while loading
