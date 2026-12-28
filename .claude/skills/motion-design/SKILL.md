---
name: motion-design
description: "UI animation and motion rules: animation principles, 40 named motion effects (zoom through, pop-in, text scramble, shared element transition and more), named micro-interactions AI skips unless asked (arrow relay, letter roll, selection hop), premium motion specs with exact timings/scales, and premium UI animations to request by name. Use when adding, specifying, or reviewing animation, transitions, hover/press feedback, loaders, or any interface motion."
---

# Motion Design

Apply these rules whenever adding or reviewing animation, transitions, or interaction feedback. Name effects precisely instead of describing them vaguely.

## Animation principles

- Squash & stretch: elements compress slightly on impact and stretch
  in motion, so they feel like they have weight.
- Anticipation: add a small wind-up/pull-back before a big movement
  so users see it coming.
- Staging: direct attention to one thing at a time; don't animate
  everything at once.
- Pose to pose: define the key states and let CSS/transitions
  interpolate between them.
- Follow-through: trailing parts keep moving briefly after the main
  element stops, then settle.
- Slow in & slow out: always ease in and out — never animate at a
  constant (linear) speed.
- Arcs: move elements along curved paths, not straight lines.
- Secondary action: add a small supporting flourish that reinforces
  the main action.
- Snappy timing: keep UI animations under 300ms; duration sets the
  feel.
- Exaggerated feedback: push feedback slightly past realistic so the
  moment registers.
- Solid drawing / 3D: give flat elements depth and volume.
- Appeal: overall polish is the sum of small details done with care.
- Frequency of use (Emil Kowalski): the more often an interaction is
  used, the less it should animate. Keyboard-driven and repeated
  actions get little or no animation.

## Motion vocabulary

Named effects — use these terms when specifying/prompting animation:

- **Zoom through** — camera dives into an element and emerges on the
  other side into the next scene.
- **Pop-in** — element bounces/scales into view instead of just
  appearing.
- **Liquid transition** — liquid floods the frame and resolves into
  the next scene.
- **Count-up** — a number rapidly increments and lands on its final
  value.
- **Particles** — many tiny pieces burst out and scatter.
- **Mask transition** — next scene is revealed inside a growing
  shape/clip.
- **Kinetic typography** — the text itself animates (letters flip,
  spin, or assemble into words).
- **Shape morph** — one shape smoothly melts/transforms into another.
- **Parallax** — near layers move faster than far layers, creating
  3D depth on scroll or cursor move.
- **Glitch** — image briefly breaks up as if malfunctioning.
- **Burst** — lines/dots shoot outward the moment something appears.
- **Shape transition** — shapes sweep across the frame, uncovering
  the next scene.
- **Typewriter** — text reveals one character at a time.
- **Motion trail** — moving element leaves fading copies behind it.
- **Flip** — element rotates over like a card to show its other side.
- **Liquid motion** — shapes stretch and merge like water droplets
  (gooey/metaball effect).
- **Line draw** — a line/stroke draws itself on, as if sketched live.
- **Overshoot** — element goes slightly past its target, then settles
  back (spring easing).
- **Light sweep** — a band of light glides across a surface.
- **Impact shake** — the whole frame shakes briefly when something
  lands/hits.


More named effects (part 2):

- **Shatter** — screen cracks like glass and the pieces fly off.
- **Exploded view** — a product splits into its layers to show what's
  inside.
- **Text scramble** — random characters shuffle, then lock into the
  real word.
- **Pixelate** — image breaks into large blocks, then sharpens or
  switches.
- **Page curl** — page peels back from a corner like paper.
- **Wave text** — letters rise and fall in sequence, each slightly
  after the one before.
- **Cube transition** — next screen rotates in like the face of a cube.
- **Kaleidoscope** — mirrored pattern spreading from the center.
- **Text mask** — image/video shows through letter shapes.
- **Push transition** — next scene slides in, shoving the old one out.
- **Variable font animation** — letters smoothly shift weight/width
  along a variable-font axis.
- **Motion path** — element follows a drawn route/curve.
- **Blinds transition** — next scene revealed through thin strips.
- **Repeater** — one shape copied around in a circle/pattern.
- **Text on a path** — text flows along a line or curve.
- **Stop-motion style** — choppy ~8fps movement for a handmade feel.
- **Wiggle** — small continuous random shakes.
- **Ping-pong loop** — plays forward, then backward, on repeat.
- **Line boil** — hand-drawn lines wobble slightly every frame.
- **Split screen** — frame divides to show multiple scenes at once.

## Micro-interactions for polish

AI-generated UI skips these unless asked for by name — specify them
explicitly (Den Kravchu's list):

- **Arrow relay** — on hover, a link/button arrow slides out one side
  while a fresh arrow slides in from the other, like a baton pass.
- **Letter roll** — text rolls vertically letter-by-letter (or as a
  whole) to a duplicate copy on hover, like a slot machine.
- **Square fill** — a small square fills/wipes in behind or beside
  the label on hover (often the nav/active indicator).
- **Tracing outline** — a border stroke draws itself around the
  element on hover/focus (line-draw applied to the perimeter).
- **Lift and tilt** — card lifts with shadow and tilts slightly
  toward the cursor on hover (subtle 3D parallax).
- **Closing brackets** — bracket characters [ ] slide inward to hug
  the label on hover/active.
- **Button becomes "Sent"** — submit button morphs through states:
  label → spinner/checkmark → "Sent", instead of a separate toast.
- **Selection hop** — the active tab/pill indicator hops/slides to
  the newly selected item rather than teleporting.
- **Plus to cross** — a + icon rotates 45° into an × when its
  accordion/menu opens (and back on close).
- **Pen underline** — link underline draws in from one side on hover
  (scaleX from left), rather than fading in.
- **Cursor ring** — a custom ring follows the cursor and expands/
  changes over interactive elements.


More micro-interactions (ask by name, part 2):

- **Physics drag and drop** — dragged item leans/tilts more the faster
  you move it.
- **Hue rotation** — text/element colors cycle continuously through
  the spectrum.
- **Flipping chevron** — disclosure arrow flips as its panel opens.
- **Morphing icons** — icons transform into each other (menu → ×)
  instead of swapping.
- **Reasoning scroll** — AI thinking text scrolls up two lines at a
  time with faded edges.
- **Overshoot toggle** — switch travels slightly past its stop, then
  settles.
- **Stacking banners** — new banner lands on top; older ones shrink
  and fade behind it.
- **Diagonal badge pop** — notification badge slides in diagonally
  from the corner and pops while the icon stays still.
- **Ease-out resize** — resizing card starts fast, decelerates into
  its final size.
- **Dot-matrix reveal** — loading photo covered by blinking dots out
  of sync, then the photo fades in.


Interaction feedback details:

- **Pulse to confirm** — success gets a felt pulse/scale beat, not
  just a "Saved" label.
- **Grow the same element** — expand the tapped element into the next
  view instead of swapping screens, so the eye never loses it
  (shared-element transition).
- **Blur icon swaps** — crossfade icons with a blur so the swap reads
  as a morph, not a glitch.
- Dim everything else to stage the focus; if everything's loud,
  nothing is.


More micro-interactions (ask by name, part 3, Braxton Bruzzy):

- **Toggle squash** — switch knob stretches as it slides, then lands
  round.
- **Hold to confirm** — press-and-hold fills to confirm; releasing
  early drains it back (safer deletes).
- **Magnetic button** — button leans toward the cursor; its label
  leans further.
- **Tab pill glide** — active pill's front edge moves first, back
  edge catches up.
- **Skeleton handoff** — the shimmer itself reveals the content; no
  hard swap from placeholder to real.
- **Button to progress** — button morphs into its own progress bar,
  then back.
- **Origin-aware menu** — menu grows out of the button clicked, not
  from nowhere.
- **Search expand** — search icon unrolls into the field and slides
  aside.
- **Velocity tilt** — dragged bubble/element swings with drag speed.
- **Liquid heart** — like/favorite fills like sloshing glass, then
  settles.

Transition types (pick by what changed):

- **Context transition** — content changes but structure stays put;
  animate the content swap in place.
- **Drill transition** — moving between hierarchy levels (list →
  detail); slide/zoom to show depth direction.
- **Continuity transition** — common elements persist and morph
  between screens (shared-element), so the UI never "jumps."

## Premium motion details (exact values)

Cheap vs. premium is mostly motion quality. Concrete specs:

- **Button press** — scale down to ~95% on press, spring back on
  release.
- **Pull to refresh** — resistance: finger travels 100%, list follows
  only ~35% (rubber-banding).
- **Rolling numbers** — digits roll into place staggered ~100ms apart
  (odometer style, not a plain count-up).
- **Drag to reorder** — dragged item lifts to ~105% scale with shadow;
  siblings slide out of the way to preview the drop slot.
- **Card expand** — ease-out (fast start, slow finish), ~350ms.
- **Success tick** — draw the circle first, then the checkmark inside
  it, ~470ms total.

More smooth-motion specs (interfaces that snap between states feel
cheap — animate the in-between):

- **Bottom sheet** — tracks the finger 1:1 while dragging, then
  springs to its snap point on release.
- **Tooltip** — scales/grows out of its arrow (origin-aware), never
  just pops in.
- **Typing dots** — dots rise staggered ~100ms apart while the bubble
  expands open.
- **Toast stack** — new toast slides up ~64px; the previous one steps
  back (scales down / moves up) behind it.
- **File drop / drag** — item lifts to ~110% when grabbed, settles
  into the drop target at reduced scale (~55% thumbnail).
- **Payment success** — checkmark draws first, then a small confetti
  burst (~18 pieces) falling under realistic gravity.

## Premium UI animations (ask by name)

- **Bending photo zoom** — tapped photo opens full-screen, bending
  slightly as it expands.
- **Blurred page slide** — next page slides in with a touch of motion
  blur for polish.
- **Rim glow button** — soft glow around the button edge, slowly
  shifting color.
- **Magnetic slider** — release anywhere; thumb snaps to the nearest
  setting.
- **Fast-exit modal** — modal enters quick and smooth, exits even
  faster; make this the default for all modals.
- **Staggered fade-in** — text/answers appear word by word with a fade.
- **Traveling tooltip** — one tooltip that slides between hovered
  buttons instead of reappearing.
- **Dot matrix loaders** — loading states on a shared dot grid, dots
  lighting in different sequences.
- **Gap-opening reorder** — dragging an item makes siblings part to
  show exactly where it will land.
- **Gravity dissolve** — deleted item breaks apart and falls with
  accelerating gravity.

## Web effects (showpiece interactions)

Heavier, site-defining effects — use one per page, not all of them:

- **Clip-path reveal** — scrolling grows a clip-path mask from a logo/
  shape to full width.
- **Click physics** — a click kicks pieces outward, springs pull them
  back home.
- **Cursor reveal** — cursor paints a mask revealing the layer beneath.
- **Particle vortex** — scroll-driven shader swirling a huge particle
  field (~120k).
- **Cursor repel** — particles flee the cursor, then flow back.
- **Image sequence** — scroll position scrubs through a frame sequence
  (e.g. 210 frames) like a video.
- **Spring physics follow** — 3D model follows the cursor with
  secondary motion lagging behind (cloth/sleeves swing).
- **3D product flip** — click spins the product; label swaps mid-turn.
- **3D hover tilt** — CSS perspective tilts the image with the cursor.


More showpiece effects (part 2):

- **Particle morph** — scroll morphs a particle form into another
  (orb → spiral galaxy).
- **Wind simulation** — a click sends a gust through a field of
  objects (e.g. 210 seats ripple).
- **Interactive grass** — cursor bends hundreds of thousands of grass
  blades; they spring back.
- **Pixel transition** — squares fill the screen in a ragged wave,
  then clear to the next scene.
- **Motion-blurred trail** — shader passes smear imagery along the
  cursor's path.
- **Displacement hover** — SVG displacement filter warps a photo
  while hovered.
- **Stacking sections** — next section slides over the previous,
  which shrinks beneath it.
- **Horizontal scroll** — pinned panel converts vertical scroll into
  sideways travel.
- **Scroll text fill** — letters fill with color one by one as you
  scroll.

More named effects (part 3, Ryan Naghibzadeh):

- **Glass shatter** — one click cracks the whole page like glass; the
  next page sits right behind it.
- **Silk page** — page hangs like a sheet of fabric; the cursor pulls
  and drapes it.
- **Flashlight mode** — site goes pitch black; the cursor is the
  flashlight beam revealing content.
- **Pour scroll** — scrolling fills the page like liquid in a glass,
  waves and all.
- **Pond ripple** — cursor touches the page and it ripples like water.
- **Photo trail** — photos drop behind the cursor as it moves,
  leaving a trail.
- **Sunset scroll** — scrolling sets the sun and turns the whole page
  to night.
- **Follow text** — every headline letter turns to face the cursor.
- **Book flip** — each scroll turns the site like a page in a book.
- **Liquid glass menu** — glass menu that bends/refracts everything
  behind it as you scroll.

## Preloaders & loading screens

For sites/apps where a brief branded load is part of the experience
(never let a preloader outstay the actual load):

- **Moon window** — a moon/circle opens into the scene (e.g. a 3D city).
- **Page turn** — progress counts to 100, then the page peels away.
- **Photo stack** — photos stack up; the last one expands to fill
  the screen as the hero.
- **Split-flap board** — airport-style tiles flip into the brand name.
- **Pipe weld** — progress runs through a pipe that welds the logo
  together.
- **Step ticker** — loading steps roll upward as the scene loads.

## Before finishing

- [ ] Nothing animates linearly; entrances ease out, UI motion stays under ~300ms
- [ ] Frequent/keyboard actions animate little or not at all
- [ ] Elements animate from their trigger (origin-aware) and can be interrupted mid-flight
- [ ] Press/hover/drag feedback uses the exact specs above, not default fades
- [ ] prefers-reduced-motion is respected; motion never blocks the next input
