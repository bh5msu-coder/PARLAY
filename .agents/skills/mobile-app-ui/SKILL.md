---
name: mobile-app-ui
description: "Mobile app interface rules: tab-bar and mobile navigation upgrades (floating pill bar, thumb-zone search, shrinking bar, swipe between tabs) and app components to request by name (picker wheel, action sheet, avatar stack, context menu and more). Use when designing or building mobile app screens, navigation, or native-feeling components. Pair with design-polish for visual rules and motion-design for animation."
---

# Mobile App UI

Apply these rules when designing or building mobile app screens and navigation. The default flat tab bar is the tell of a vibe-coded app — upgrade it.

## Mobile navigation & tab bars

The default flat tab bar is the tell of a vibe-coded app. Upgrade it:

- **Floating pill tab bar** — detached from the screen edge, rounded,
  with shadow; content scrolls beneath it.
- **Thumb-zone search** — bottom right, where the thumb rests, not
  top-right. Bottom zone holds one primary element: floating pill
  bar OR expanding bottom bar OR thumb search — pick one, don't
  stack all three.
- **Animated tab icons** — icons animate (fill, bounce, morph) when
  tapped/selected.
- **Shrinking tab bar** — bar compacts/hides as the user scrolls down,
  returns on scroll up.
- **Collapsing large title** — big page title shrinks into the top
  bar as you scroll.
- **Swipe between tabs** — horizontal swipe switches tabs, not just
  tapping. Gesture priority: system edge-back wins at the edge;
  carousels/row-swipe/bottom-sheet drag own their elements; tab
  swipe and swipe-back-anywhere only on plain content areas.
- **Long-press shortcuts** — long-pressing a tab pulls up quick
  actions for that section.
- **Expanding bottom bar** — bottom bar grows into a full menu when
  tapped.
- **Slide-over side menu** — drawer pushes the whole screen sideways
  rather than overlaying it.
- **Swipe back anywhere** — back gesture from anywhere on plain
  content, not only the edge — but never steal it from carousels,
  row actions, sliders, or sheet drags (see gesture priority).


Mobile-web details (feel native in the browser):

- **Inputs at 16px+** — smaller input text makes iPhones zoom in on
  tap.
- **Kill the tap flash** — transparent tap highlight; give links and
  buttons their own `:active` state instead.
- **Right keyboard per field** — `inputmode="numeric"` for numbers,
  `type="email"` for email, `autocomplete="one-time-code"` so SMS
  codes autofill, `enterkeyhint="send"` in chat inputs.
- **Hover only where hover exists** — wrap hover styles in
  `@media (hover: hover)` so they don't stick after a tap.
- **Overscroll containment** — popups/sheets get
  `overscroll-behavior: contain` so scrolling them never scrolls the
  page behind.
- **No double-tap zoom on buttons** — `touch-action: manipulation`.
- **Scroll-snap carousels** — mandatory snap on the track, align on
  each card, so every swipe lands on a card.
- **Theme without the flash** — set the theme in a blocking script
  in the head so refresh never paints the wrong theme; disable
  transitions during a theme switch so everything doesn't animate.
- **Anchor offset** — `scroll-margin-top` equal to the sticky header
  height so anchored headings don't land underneath it.
- **Viewport units by job** — `100dvh` for app shells that should
  track Safari chrome; `svh` for heroes/sections that must not
  resize/jump as chrome shows/hides; never bare `100vh` on mobile
  (see Safe areas & viewport).

Nine iOS feedback patterns (David Mráz — vocabulary to name):

- **Dynamic Island** — live status in the expanding top pill.
- **Live Activity** — ongoing event (delivery, score, timer) on
  lock screen / island, updated in place.
- **HUD** — transient centered overlay (volume, saved) that
  fades without blocking.
- **Action sheet** — bottom sheet of choices for one item,
  destructive option separated in red.
- **Swipe actions** — row swipe reveals contextual actions.
- **Haptic feedback** — tactile ticks on toggles, snaps, success;
  pair with visual change, never alone.
- **Jiggle mode** — long-press edit state, icons wiggle with
  delete badges.
- **Symbol effect** — SF Symbol animates (heart fills/bounces)
  on state change.
- **Shake to undo** — physical shake offers undo of last edit.

## App components by name

Ask for these by name — AI builds them correctly when named:

- **Picker wheel** — iOS-style spinning drum selector (date/time).
- **Rating stars** — tappable star row for 1–5 ratings.
- **Search bar** — dedicated search field, often with cancel action.
- **Avatar stack** — overlapping profile pictures showing a group.
- **Switch** — on/off toggle.
- **Breadcrumbs** — path trail showing location in a hierarchy.
- **Slider** — draggable thumb on a track for a value/range.
- **Modal** — centered dialog over a dimmed backdrop.
- **Context menu** — long-press/right-click menu of item actions.

## App store screenshots

Screenshot sets that sell the app (Charles Liu's redesign series):

- **Brand colors, not AI purple** — build the set from colors/type
  the brand already owns, so it's recognizable before the logo.
- **One short headline per screenshot** — they render tiny in
  search; the real app UI does the rest.
- **First three carry it** — most people only see the first 3 in
  search: hook, proof, and best feature go there.
- **Social proof with volume** — "4.8 ★ · 43M ratings" under the
  name; a rating without volume reads as a claim.
- **Awards up front** — a trusted award/credential early makes
  everything after it look better (halo effect).
- **One continuous scene** — a single sky/route/progress bar runs
  across every screenshot, so swiping feels like progress.
- **Break out of the phone** — key UI/covers spill past the device
  frame and across screenshot edges for depth.
- **Signature move** — repeat one brand-owned element (word tiles,
  route line, mascot) so any single screenshot is identifiable.
- **Anchor with numbers** — "as low as $0", "3–7 min" set the scale;
  vague "affordable/quick" doesn't.
- **Equal-lightness color fields** — same OKLCH lightness keeps
  fields visually even, but lightness ≠ WCAG contrast (relative
  luminance, hue/chroma matter) — verify each text/background pair
  hits 4.5:1 before shipping.

## Safe areas & viewport

- **Safe-area insets** — pad fixed bars/sheets with
  `env(safe-area-inset-*)`; `viewport-fit=cover` only when you
  handle the insets yourself.
- **Dynamic Island / notch** — top content clears the island inset;
  floating pills sit below it, never under it.
- **Viewport units by job** — `dvh` app shells tracking browser
  chrome, `svh` stable heroes/sections, `lvh` only for backgrounds
  meant to bleed under chrome. Never bare `100vh` on mobile.
- **Keyboard viewport** — inputs scroll into view above the
  on-screen keyboard; bottom bars hide or ride up, never cover the
  field or its error.
- **Orientation** — landscape phones keep primary actions reachable;
  don't lock orientation unless the content truly requires it.

## Before finishing

- [ ] Tab bar is not the flat default; search sits in the thumb zone
- [ ] Safe areas respected (notches, home indicator); tap targets ~44px
- [ ] Components requested by their proper names so they are built correctly
- [ ] Back gesture and tab switching work the way platform users expect
