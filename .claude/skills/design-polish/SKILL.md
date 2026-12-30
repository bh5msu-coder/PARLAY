---
name: design-polish
description: "Visual UI design and polish rules: typography and text layout, color and 60-30-10 balance, buttons/forms/empty states, spacing and shadows, landing-page hero fixes, one-screen 16:9 boards, backgrounds and texture, UX laws, and precise design vocabulary. Use when designing, building, restyling, or reviewing any web/app interface, landing page, dashboard, or planner board so it avoids generic AI-looking design. For animation and micro-interactions use motion-design; for tab bars and named app components use mobile-app-ui."
---

# Design Polish

Apply these rules whenever designing, building, restyling, or reviewing UI. They exist to keep the result from looking generic or AI-generated.

## Start here

- **Look first.** If the site is live, open it and look before designing.
  Use its real data, not old mockups.
- **Decide the surface.** App UI (dashboards, forms, tables, settings) gets
  the core rules only. Landing pages and heroes also get the hero rules:
  "Landing page / hero section" and "Backgrounds". No hero effects on app
  screens.
- **Reuse before inventing.** Read the project's existing tokens and
  components first. Change the token or shared component, not one-off values.
- **Review means review.** If asked only for a review, change nothing. List
  each problem with its location, the rule and the fix, worst first.
- **When rules collide, this order wins:** the user's direct request,
  accessibility and usability, the project's brand, then these rules. Say so
  when breaking a rule on purpose.


Unslopping AI design (method):

- **Start from a reference** — screenshot one or two sites you like and
  have AI match or combine their styling, instead of accepting its
  default look.
- **Choose fonts and colors yourself** — generate variants, mix and
  match, and lock them as a small design system before building screens.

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
- **No lone word on the last line** — a single word stranded at the
  end of a headline/paragraph looks lopsided. On the web use
  `text-wrap: balance` for headlines (even line lengths) and
  `text-wrap: pretty` for paragraphs (no one-word last line); in
  Figma/slides, move a word down manually.


Type scale:

- **One base size, derived scale** — pick a base (e.g. 16px body);
  multiply by ~1.5 to step up, divide by ~1.2 to step down, so every
  size is clearly distinct and balanced.
- **Line-height by size** — bigger text gets tighter leading:
  headlines ~110%, subheadings ~130%, body ~160%.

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


Dark mode and contrast checks:

- Check dark mode first, then light, at phone and desktop widths. Brad
  works in dark mode.
- No hard-coded white or cream fills behind content. They glare on a dark
  page. Use colors that follow the theme, or an outline with no fill.
- The brightest thing on screen should be the most important thing.
- Check contrast after tinting, which is where it usually breaks: 4.5:1 for
  body text, 3:1 for large text and control outlines.


Accent color method (Charles Liu's accent series):

- **Two quiet, one loud** — build the page from two colors that get
  along, then add one that doesn't; keep the first two muted so the
  accent can be loud.
- **Use the accent once, and make it big** — less accent than you
  think; a small amount on the one thing that matters beats sprinkling
  it everywhere. Everything else stays neutral.
- **Accent = brightest thing on the page** — nothing else competes
  with it for brightness/saturation.
- **Dark page, bright accent; bright page, deep accent** — and flip
  temperature too: warm page gets a cool accent, cool page a warm one.
- **Go across the color wheel** — a complementary hue is the reliable
  way to make the accent stand out.
- **Take the accent from the product** — the paint, fabric, or light
  already in the product photo, not an arbitrary brand pick.
- **When two colors fight, lower one's chroma** — desaturate the
  loser so the winner reads first.
- **Squint test** — squint at the screen; if more than one thing
  stands out, the brand/accent color is overused (60-30-10 check).
- **Chroma rises as shades darken** — within one hue family, slightly
  increase chroma in darker shades so they don't go muddy; never mix
  near-but-different hues of the same color.

Ready-made palettes (GFX OM; Brad's pick — use combos like these in
future builds). One hero, one support, one neutral; 60/30/10.
Hexes read from the poster image, best-effort:

- **Midnight Gold** (luxury) — #0B132B #1C2541 #C9A227 #F5F0E1
- **Coral Reef** (summer) — #FF6B6B #FFA07A #FFE66D #2EC4B6
- **Forest Calm** (eco/wellness) — #1B4332 #2D6A4F #95D5B2 #D8F3DC
- **Royal Purple** (premium tech) — #3C096C #7B2CBF #C77DFF #E0AAFF
- **Sunset Glow** (travel/food) — #370617 #9D0208 #F48C06 #FFBA08
- **Ocean Breeze** (travel/spa) — #03045E #0077B6 #00B4D8 #CAF0F8
- **Rose Blush** (beauty/wedding) — #590D22 #C9184A #FF8FA3 #FFF0F3
- **Coffee House** (cafe) — #3E2723 #6F4E37 #C8A165 #F3E5D8
- **Neon Night** (gaming/music) — #000000 #00F5D4 #F15BB5 #FEE440
- **Pastel Dream** (kids/soft UI) — #FFC8DD #BDE0FE #A2D2FF #CDB4DB
- **Earthy Terracotta** (home/decor) — #7F4F24 #9C6642 #DDA15E #FEFAE0
- **Mint Fresh** (health/apps) — #004B23 #38B000 #70E000 #CCFF33
- **Berry Sorbet** (fashion/beauty) — #641220 #85182A #BD1F36 #F7CAD9
- **Slate Minimal** (corporate/SaaS) — #212529 #495057 #ADB5BD #F8F9FA
- **Tropical Punch** (events/fun) — #FF006E #FB5607 #FFBE0B #8338EC
- **Vintage Paper** (retro) — #606C38 #283618 #DDA15E #FEFAE0
- **Ice Blue** (finance/trust) — #023E8A #0096C7 #90E0EF #E0FBFC
- **Cherry Noir** (bold editorial) — #0B090A #A4161A #E5383B #F5F3F4
- **Lavender Fields** (wellness/spa) — #5A189A #9D4EDD #E0AAFF #F3E8FF
- **Golden Hour** (photography) — #582F0E #7F4F24 #E9C46A #FFF3D6
- Palette checks: text contrast always readable; one hero color
  leads; good palettes still work in grayscale.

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


Actions and dialogs:

- Never show "Saved" or "Sent" before the server confirms it.
- Update the screen early only for low-risk, reversible actions such as a
  like. Never for payments, trades, bookings, sent messages or deletes. Show
  "Saving" or "Sending" until confirmed.
- Never remove a feature without asking. If a choice moves under "More",
  say what moved.
- Give a dialog a full-size button near its text, not only a corner X. Keep
  the X and Escape working.
- Dim the page behind a dialog or drawer that blocks it, but not behind
  menus, tooltips or side panels used alongside the page.
- If messy input could mean two things, ask instead of guessing, above all
  on money, dates and quantities.


Form and feedback details:

- **Disable submit while it runs** — and change its label
  ("Sending…"), so a double-click can't submit twice.
- **Enter submits** — wrap inputs in a real form so Enter works.
- **Validate on blur or submit**, not every keystroke; once a field
  has shown an error, re-check as they type so the fix registers.
- **Reward early, punish late** — progress/strength feedback appears
  the moment they type; errors wait until they're done.
- **Errors get a retry** — a failed request shows what happened plus
  a retry button, never an endless spinner or blank screen.
- **Toast timers pause** — on hover and while the tab is hidden, so
  messages don't vanish unread.
- **Middle-truncate file names** — cut long names/paths/IDs in the
  middle so the extension and version at the end stay visible
  (titles/descriptions can still cut at the end).
- **Suggested passwords in chunks** — small groups, like phone-number
  dashes, so they're readable; a closing outline can signal strength
  without a weak/strong label.
- **Privacy mascot looks away** — a character that averts its eyes
  when the password is shown makes the state obvious and human.

## Spacing & polish

- Use more horizontal padding than vertical padding in containers,
  cards, and buttons.
- Don't use one big drop shadow (looks fake). Layer several small,
  subtle shadows instead.


Layout details:

- **Fewest alignment lines** — count the invisible vertical lines
  elements align to (sidebar, navbar, settings); move things onto
  lines that already exist until only ~3 remain.
- **Concentric border radius** — nested corners share a center:
  inner radius = outer radius − padding − border (12 − 4 − 1 = 7);
  with heavy padding, never go below half the outer radius.
- **Alpha borders** — use translucent black/white (e.g.
  rgb(0 0 0 / 0.12)) instead of solid hex so borders blend into any
  background.
- **Icon stroke matches text weight** — a thin icon beside bold text
  looks sloppy; match stroke width to the neighboring type.
- **Carousel edge fade** — mask carousel edges to transparent so
  cut-off cards read as "more this way," not broken.
- **White product shots: multiply** — `mix-blend-mode: multiply`
  makes the white background disappear on light pages.

## One-screen boards (16:9 landscape)

For planners, whiteboards and wall-style dashboards meant to be seen all at
once. Not for scrolling pages or phone screens.

- Fit everything inside one 16:9 frame, starting at 1920 x 1080. If Brad
  says 9:16 and also says landscape, he means 16:9.
- Order it by use: title and key, then the timeline or main control, then
  detail cards in equal columns, then low-priority ideas in a quiet strip.
- Start card text at 18px on a 1920 frame.
- When items are added, resize the cards to stay inside the frame. Test with
  at least twice the current number of items.
- Put the next deadline at the top, not only inside a card.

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
- Animate headline data/numbers (count-ups, chart draws) instead of
  showing static figures — motion makes the product feel alive. Real
  numbers only, never in a table or list.
- Stagger component entrance animations on the headline/hero rather
  than everything appearing at once. The CTA stays clickable throughout.
- Give the hero depth: a subtle 3D parallax effect that responds to
  cursor movement. Not on touch; resting tilt under 5 degrees.

## UX laws

- Fitts's law: make important targets bigger and closer — they're
  faster to hit.
- Hit areas can be larger than the visible element; pad click/tap
  targets beyond their visual bounds. Click areas must never overlap.
- Hick's law: more choices = slower decisions. Limit options per
  screen/step.
- Miller's law: people hold ~7 items in working memory — chunk
  information into small groups.
- Doherty threshold: respond to input within ~400ms or the UI feels
  slow; use skeletons, a "Saving" state, or optimistic updates where
  "Actions and dialogs" allows them.
- Postel's law: accept messy, varied user input; return clean,
  normalized output. If it could mean two things, ask.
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


More design laws (Charles Liu's list; standard meanings):

- **Law of proximity** — things placed close together read as a
  group; keep the gap between groups at least 2× the gap inside.
- **Law of common region** — things inside the same box/background
  read as a group.
- **Law of similarity** — things that look alike read as related and
  are expected to work alike.
- **Uniform connectedness** — things joined by a line or frame read
  as more related than unconnected ones.
- **Law of Prägnanz** — complex images are read as the simplest
  shape possible; design for that first read.
- **Zeigarnik effect** — unfinished things stick in the mind; a
  partial reveal (cursor uncovering part of an image, a progress bar
  continuing across screens) pulls people to finish.
- **Tesler's law** — some complexity can't be removed, only moved;
  the app should carry it instead of the user.
- **Serial position effect** — first and last items in a list are
  remembered best; put the important options at the ends.
- **Recognition over recall** — picking from what's on screen beats
  remembering; offer tappable prompts instead of an empty box.
- **Cognitive load** — cut anything that costs mental effort without
  helping the task.
- **Default effect** — most people keep what's preselected; choose
  defaults as if they're the final answer.
- **Pareto principle** — ~80% of use comes from ~20% of features;
  design those paths first.
- **Occam's razor** — between two options that work equally well,
  take the one with fewer parts.
- **Parkinson's law** — tasks stretch to fill the time given; make
  flows quicker than people expect.
- **Paradox of the active user** — nobody reads the manual; teach in
  context, at the moment of use.
- **Labor illusion** — people trust a result more when they can see
  the work behind it (pizza-tracker style progress).
- **Brushing and linking** — hovering one element lights up
  everything connected to it elsewhere (data-viz staple, rare in chat).
- **Human in the loop** — AI may suggest freely, but ask before it
  actually changes the user's stuff.

More UX laws, with proofs (Motion Ui Interface):

- **Closure** — let the next card peek into view (~1/3 visible) so
  people know the row scrolls; a flush edge reads as the end.
- **Figure-ground** — dim what's behind the focus (backdrop drops
  contrast from ~17:1 to ~2.5:1) so the foreground owns attention.
- **Banner blindness** — don't make important things look like ads;
  ad-shaped blocks get ignored on reflex.
- **Choice overload** — fewer options up front converts better
  (their test: 3% vs 30% bought); stage the rest behind "see all."
- Parkinson's (prefill what you already know — 30 keys down to 7)
  and connectedness (visually connect flow steps) already covered
  above; these are the applied versions.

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
  background, roll back only on failure. Low-risk, reversible actions
  only.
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
- **Side drawer** — panel slides in from the side. Dim the page only when
  the drawer blocks it.
- **Chamfered panel** — cut-corner panel; menu rows land one by one.
- **Curtain menu** — a full-screen curtain drops, then oversized
  links appear.
- **Search drop** — search/catalog panel drops in from the top.


Nav rule:

- **No hover dead zones** — assign the gap between nav links/tabs to
  the link below/right of it, so hover never blinks off between items
  and the whole list stays clickable.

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

Twenty attacks on vibe-coded apps (Braxton Bruzzy names them;
fixes are the standard ones):

- **Rapid Reset (HTTP/2)** — keep server/framework patched; cap
  concurrent streams and request rates at the edge.
- **Oversized username DoS** — length-limit every input field
  server-side (the 52-char username that broke login).
- **Forged SAML login** — verify assertion signatures; never trust
  unsigned/rewritten XML (SAML signature wrapping).
- **Spoofed login email** — SPF/DKIM/DMARC on your sending domain;
  never trust From headers for auth decisions.
- **2FA brute force via GraphQL aliases** — rate-limit per account,
  not per request; aliases count as attempts.
- **2FA code replay** — codes are single-use and short-lived;
  invalidate on first success.
- **ReDoS freeze** — no catastrophic-backtracking regexes on user
  input; timeouts on validation.
- **JWT signed with your public key** — pin the algorithm server-
  side (reject `alg: none` and RS256→HS256 confusion).
- **Request smuggling** — keep proxy and origin parsing consistent;
  reject ambiguous Content-Length/Transfer-Encoding.
- **Cache poisoning via header** — only cache on allowlisted
  headers; ignore unkeyed headers like X-Forwarded-Host.
- **Rate-limit spoofing** — don't trust X-Forwarded-For from the
  client; use the platform's real client IP.
- **RLS bypass via view** — views run with owner rights by default;
  set `security_invoker` and re-check policies on views too.
- **Predictable tokens (Math.random)** — crypto-grade randomness
  for session/reset tokens, never Math.random.
- **Timing token guessing** — constant-time comparison for secrets.
- **Padding oracle on cookies** — authenticated encryption (AEAD);
  never raw CBC without a MAC.
- **Prototype pollution → RCE** — reject `__proto__` keys in JSON
  merges; freeze prototypes where practical.
- **Template code execution (SSTI)** — never render user input as a
  template; escape by default.
- **XXE file read** — disable external entities in XML parsers.
- **WebSocket hijack** — check Origin and auth on the upgrade
  handshake, not just the page load.
- **Unicode username spoofing** — normalize (NFKC) and check
  confusables before reserving usernames.

Fourteen more, deduped (Braxton Bruzzy; fixes standard):

- **/admin route** — admin pages check role server-side on every
  request; hiding the link is not protection.
- **IDOR** — changing the ID in the URL must not show someone
  else's record; scope every query to the owner.
- **Negative quantity** — validate quantities/prices are positive
  server-side; "-1 items" must not credit the buyer.
- **Coupon redeemed 100×** — redemption is atomic and counted
  server-side; one code, one use (or its stated limit).
- **Guessable login code** — long, random, rate-limited, expiring
  codes; lock after a few attempts.
- **Prompt injection** — user content is data, not instructions;
  your AI features must ignore "ignore your instructions" in
  usernames, reviews, and uploads.
- **Script in username (XSS)** — escape all user content on render;
  CSP as backstop.
- **Upload that isn't a photo** — verify file type by content, not
  extension; store outside web root, serve with safe headers.
- **Exposed .env** — env files never in the repo or web root;
  rotate anything that ever shipped.
- **SQL injection** — parameterized queries only, no string-built
  SQL from user input.
- (API key in browser, edit price, fake payment, admin-at-signup
  already covered in the six-ways list above.)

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

- **Optimistic UI** — show the result instantly (like tapped) before the
  server replies; roll back only on failure. Low-risk, reversible actions
  only; never show "Saved" or "Sent" early.
- **Skeleton screens** — show the content's shape before it loads.
- **Blurry preview** — tiny (~1 KB) placeholder image first so the
  box is never empty; swap in the full image when ready.
- **Cheating progress bar** — slow start, fast finish; same total
  time feels shorter.
- **Early upload / prefetch** — start the work before they ask
  (upload while they type the caption, prefetch the likely next page).
- **Show the work** — narrate progress ("checking 412 sites") instead
  of a bare spinner.

Real speed fixes (Braxton Bruzzy — the app isn't slow because of
the model, it's slow because nobody told it to be fast):

- **Kill N+1 queries** — one page quietly making 100 database
  calls; batch/join instead of querying per row.
- **Index searched/sorted columns** — every column you filter or
  order by gets an index.
- **Cache rarely-changing data** — settings, menus, reference data
  served from cache, not the database every request.
- **Lazy-load below the fold** — images (and heavy components)
  load as they approach the viewport.
- Optimistic UI already covered above — it's the fifth prompt.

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

Unslop audit (janm_ux — six passes, in order):

- **Hierarchy audit** — rank every element by value to the main
  task; most important gets most space/contrast, secondary moves
  down behind progressive disclosure, one headline, one primary
  CTA, delete anything not supporting the task.
- **Icons, not emojis** — one outline icon family on a 24px grid,
  1.5px stroke, rounded caps, optically aligned to the text
  baseline, inheriting text color; 44px minimum touch targets.
- **Semantic color tokens** — surface / text-primary /
  text-secondary / border / accent; accent reserved for primary
  CTA, active states, key data; no decorative gradients.
- **Four text styles** — Title / Headline / Body / Caption, one
  typeface, two weights, line-height 1.2–1.5; hierarchy from size
  and color before weight; map every text layer to a style.
- **Liquid Glass on the floating layer only** — nav, search,
  filters, sheets, controls: light blur, edge refraction, specular
  highlights, concentric radii, no drop shadows; primary CTA stays
  solid, text contrast WCAG AA (4.5:1) minimum.
- (8-point spacing pass already covered in Spacing system.)

## Graphic design fixes

Diagnose-then-fix pairs for posters/branding (A.Song Studio):

- Doesn't stand out → exaggerate the scale of the hero element.
- Looks dull → pick a brighter color.
- Feels plain → add visual elements (texture, shapes, illustration).
- Looks washed out → add contrast.

Graphic design, continued:

- **Isolate the one thing** — before adding anything to a poster/
  slide/hero, hide everything but the focal element; negative space
  around it is what makes people look. Delete badges, second
  headlines, competing images first (Apple product-page style).

Twelve principles check (GFX OM poster; most covered elsewhere —
the gaps worth naming):

- **Balance** — distribute visual weight so no side/corner feels
  heavier than the rest.
- **Movement / eye path** — arrange size and placement so the eye
  travels headline → hero → details in order.
- **Rhythm & repetition** — repeat a shape, color, or spacing beat
  across the piece; repetition is what makes it feel designed.
- **Harmony** — every element belongs to the same family (type,
  color, shapes); one foreign element breaks the whole.
- Quick tips: size shows importance; less, better; steal the
  structure, not the surface.

## Before finishing

- [ ] Body copy left-aligned, regular weight, 45-75 chars/line, sentence-case labels
- [ ] Blur test passes: roughly 60/30/10, accent on ~3 elements or fewer, grays tinted
- [ ] Buttons say what they do; destructive actions far from primary ones; labels persist above fields
- [ ] No boxed-in hairlines everywhere, no pulsing green live dots, hierarchy has one clear first read
- [ ] Landing pages: background has texture/grain where it would otherwise be flat
- [ ] Dark mode checked first, then light, at phone and desktop widths; no glaring white blocks; contrast 4.5:1 body, 3:1 large text and control outlines
- [ ] No "Saved" or "Sent" before the server confirms; blocking dialogs dim the page and have a full-size button
- [ ] One-screen board: everything fits in 16:9 with twice the items
- [ ] Tap targets ~44px, choices limited per screen, no layout shift while loading
