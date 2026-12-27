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
- **Thumb-zone search** — put search at the bottom right, where the
  thumb already rests, not top-right.
- **Animated tab icons** — icons animate (fill, bounce, morph) when
  tapped/selected.
- **Shrinking tab bar** — bar compacts/hides as the user scrolls down,
  returns on scroll up.
- **Collapsing large title** — big page title shrinks into the top
  bar as you scroll.
- **Swipe between tabs** — horizontal swipe switches tabs, not just
  tapping.
- **Long-press shortcuts** — long-pressing a tab pulls up quick
  actions for that section.
- **Expanding bottom bar** — bottom bar grows into a full menu when
  tapped.
- **Slide-over side menu** — drawer pushes the whole screen sideways
  rather than overlaying it.
- **Swipe back anywhere** — back gesture works from anywhere on
  screen, not only the edge.

## App components by name

Ask for these by name — AI builds them correctly when named:

- **Picker wheel** — iOS-style spinning drum selector (date/time).
- **Tooltip** — small label that appears on hover/long-press.
- **Rating stars** — tappable star row for 1–5 ratings.
- **Accordion** — stacked sections that expand/collapse in place.
- **Search bar** — dedicated search field, often with cancel action.
- **Action sheet** — bottom sheet of contextual actions (iOS style).
- **Avatar stack** — overlapping profile pictures showing a group.
- **Switch** — on/off toggle.
- **Breadcrumbs** — path trail showing location in a hierarchy.
- **Slider** — draggable thumb on a track for a value/range.
- **Modal** — centered dialog over a dimmed backdrop.
- **Context menu** — long-press/right-click menu of item actions.

## Before finishing

- [ ] Tab bar is not the flat default; search sits in the thumb zone
- [ ] Safe areas respected (notches, home indicator); tap targets ~44px
- [ ] Components requested by their proper names so they are built correctly
- [ ] Back gesture and tab switching work the way platform users expect
