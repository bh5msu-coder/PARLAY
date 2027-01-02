---
name: motion-design
description: "UI animation and motion rules: animation principles, 40 named motion effects (zoom through, pop-in, text scramble, shared element transition and more), named micro-interactions AI skips unless asked (arrow relay, letter roll, selection hop), premium motion specs with exact timings/scales, and premium UI animations to request by name. Use when adding, specifying, or reviewing animation, transitions, hover/press feedback, loaders, or any interface motion."
---

# Motion Design

Apply these rules whenever adding or reviewing animation, transitions, or interaction feedback. Name effects precisely instead of describing them vaguely.

## Before you animate

These limits override every effect in this file, hero section above
included — hero count-ups/stagger/parallax count against the same
one-or-two-kinds-per-page budget.

- **Check frequency first.** Check how often the action is used before
  adding motion. Search, menus, shortcuts and table actions open instantly.
- One or two kinds of micro-interaction per page, used the same way
  everywhere.
- Never count up numbers in a table or list. They are wrong while they run.
  Never invent a stat to animate.
- Give keyboard focus the same effect as hover, and never hide information
  behind hover.
- Animate `transform` and `opacity` only. Exceptions: `blur` on small icons,
  `clip-path` for a mask reveal, `stroke-dashoffset` for a line draw, and
  `width` on a sliding tab marker.
- Reduced motion turns every effect off and shows the end state. A blanket
  `*` rule misses `::before` and `::after`, so name them too.
- Put final numbers and text in the HTML, so the page reads correctly if the
  script fails.
- Keep any resting tilt under 5 degrees. No cursor effects on touch.
- Keep the CTA clickable from the first frame. Entrance animations never
  delay it.
- When an icon changes state (copy to check, plus to cross), update its
  screen reader label too.

## Animation principles

Disney's twelve, adapted to UI (the reel lists mixed in UX laws —
those live in UX laws, not here):

- Squash & stretch: elements compress slightly on impact and stretch
  in motion, so they feel like they have weight.
- Anticipation: add a small wind-up/pull-back before a big movement
  so users see it coming (a button compressing before it launches a
  fly-to-cart arc — not success feedback, which comes after).
- Staging: direct attention to one thing at a time; don't animate
  everything at once.
- Straight-ahead vs pose-to-pose: pose-to-pose for UI — define key
  states, let CSS/transitions interpolate. Straight-ahead (frame by
  frame) only for character/illustration work.
- Follow-through & overlapping action: trailing parts keep moving
  briefly after the main element stops, then settle; parts start
  and stop at different times.
- Slow in & slow out, by direction (canonical): ease-out for
  entering/leaving, ease-in-out for moving within the screen, never
  ease-in for entrances. Linear only for continuous motion —
  indeterminate progress, rotation, marquees/tickers.
- Arcs: free-moving elements (fly-to-cart, badge bump) follow
  curved paths; constrained motion (sliders, drawers, accordions,
  tab markers) moves straight along its track.
- Secondary action: add a small supporting flourish that reinforces
  the main action (heart count ticks up).
- Timing: duration carries meaning — ~100ms snappy, ~300ms standard,
  routine UI capped at 350ms. Scoped exceptions only: success tick
  ~470ms, add-to-cart arc ~500ms, notification bell ~760ms, error
  shake ~360ms, rare deliberate celebration up to 1s. Anything else
  over 350ms needs a reason.
- Exaggeration: push feedback slightly past realistic so the
  moment registers.
- Solid drawing: give flat elements consistent volume, shading,
  shadow.
- Appeal: overall polish is the sum of small details done with care.

UI additions (not Disney — Emil Kowalski / David Mráz):

- Frequency of use: the more often an interaction is used, the less
  it should animate. 100x/day and keyboard-driven actions get
  near-zero motion; once-a-week actions can celebrate.
- **Staggering** — list items offset 30–60ms apart (canonical), not
  all at once.
- **Origin awareness** — menus/popovers grow from their trigger.
- **Rubber banding** — overscroll stretches, snaps back.
- **Interruptible motion** — animations can be reversed/retargeted
  mid-flight without snapping.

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
- **Glitch** — image briefly breaks up as if malfunctioning. Never flash
  more than three times a second (seizure risk).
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
  label → spinner → "Sent", instead of a separate toast. Show "Sent"
  only after the server confirms.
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
  just a "Saved" label. Only after the server confirms.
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


More micro-interactions (ask by name, part 4):

- **Edge glow** — screen edges glow while the app loads/thinks
  (Siri-style), instead of a spinner.
- **Text morph** — when a word changes, shared letters slide to
  their new places and new letters fade in.
- **Genie effect** — closing panel gets sucked into its button,
  like minimizing a Mac window.
- **Ring to check** — loading ring closes, becomes a checkbox, and
  draws its own checkmark.
- **Idle mascot** — characters float and blink at rest so social/
  invite screens feel alive, not clip-arty.

Micro-interaction specs (Motion Ui Interface):

- **Add to cart** — item flies an arc into the cart, badge bumps;
  ~500ms.
- **Submit button morph** — pill → spinner → tick in one shape
  (260px → 64px), never three separate elements.
- **List load stagger** — rows arrive 30–60ms apart (canonical
  stagger; ~50ms for long lists).
- **Swipe away** — follows the finger, tilts ~12°, flicks off.
- **Card flip** — 180° turn, lifts ~8% scale halfway through.
- **Notification bell** — swings ±24°, settles in ~760ms.

Twenty micro-interactions worth stealing (David Mráz):

- **Accordion** — chevron rows expanding in place (shipping,
  returns, warranty).
- **Bell ring** — notification bell shakes with a red count badge.
- **Liquid tabs** — selected pill/circle flows fluidly between
  tab icons.
- **Velocity slider** — value bubble tilts/scales with drag speed.
- **Voice record** — mic button with live waveform and timer.
- **Reaction pick** — emoji chips under a message, one highlighted.
- **Toast stack** — notifications stack and slide, each dismissible.
- **Pull to refresh** — list pulls down with a refresh affordance.
- **Drag to reorder** — rows with handles dragged into new order.
- **Pattern unlock** — 3x3 dots light as the pattern is traced.
- **Undo countdown** — "Deleted / Undo" pill with a countdown ring.
- **Slide to confirm** — handle slides across to complete ("Paid").
- **Typing bubble** — messages appear as if typed, not popped in.
- **Tilt card** — payment card tilts in 3D toward the cursor.
- **Long-press menu** — context menu pops from the pressed item.
- **Battery charge** — fill + percentage counting to full.
- **Streak flame** — flame with day dots filling in.
- **Command palette** — key-cap Cmd-K button that presses in.
- **Swipe to delete** — row swipes sideways to reveal delete.

Ten notification toast styles (StefBuilds — pick by moment, not
one toast for everything; two names are best reads of a garbled
transcript):

- **Slide in** — classic corner entry for routine confirmations.
- **Stacked** — notifications pile like cards, newest on top.
- **Progress toast** — live progress bar inside the toast for
  uploads/builds.
- **Confetti success** — celebration burst for milestones.
- **Dynamic island toast** — pill expands from top center with
  status (toast variant of the iOS Dynamic Island pattern).
- **Undo toast** — action + Undo with countdown (deletes).
- **Error shake** — toast shakes horizontally on failure.
- **Bubble pop** — scales in with a spring overshoot.
- **Ticker** — scrolling/marquee text for long messages (best
  read; transcript garbled).
- **Unlock** — lock icon flips open for access granted.

Feedback selection rule: result of an action the user just took in
place → button morphs (label → spinner → Sent, after server
confirm), no toast. Async/background events, errors needing retry,
and undoable deletes → toast. Destructive actions: reversible →
undo toast/countdown; irreversible but routine → hold-to-confirm;
irreversible and high-stakes (payment, send money) → slide-to-
confirm or typed confirmation. One pattern per app, used everywhere.

Ten menu animations (StefBuilds; garbled names read as radial
menu / command palette):

- **Hamburger morph** — icon lines morph into an X.
- **Full-screen overlay** — menu takes the whole screen, big type.
- **Circle expand** — menu grows as a circle from its button.
- **Bottom sheet** — slides up, drag to dismiss (mobile).
- **Tab bar pill** — selected pill glides between tabs.
- **Dropdown stagger** — items cascade in one by one.
- **Radial menu** — options fan out in an arc from the trigger.
- **Mega menu** — full-width panel, grouped columns.

Ten interface transitions (Charles Liu, Jan 1, 2027):

- **Momentum dial** — flick and it keeps spinning; center needle
  leans more the faster it goes.
- **Sweep reveal** — shine sweeps a gray skeleton, content
  appears right behind it.
- **Elastic tab indicator** — highlight stretches over the tapped
  tab, then shrinks to fit.
- **Hold to delete** — button fills while held, empties if
  released early.
- **Transform origin** — menu grows out of the button pressed.
- **Overshoot** — elements shift past their spot, spring back
  (someone joins a call).
- **Pixel dissolve** — image breaks into pixels, new one
  dissolves in.
- **Progress button** — upload button becomes its own progress bar.
- **Interruptible animation** — close mid-open, it reverses from
  exactly where it is.
- **Light pulse** — card slides into slot, ring of light bursts
  to the screen edges.

More toast variants (StefBuilds, Dec 30 — beyond the earlier ten):

- **Glass float** — frosted translucent toast floating over content.
- **Toaster pop** — toast literally pops up like bread; playful
  brands only.
- **Neon error** — glowing red outline for failures that must be
  noticed.
- **Chat ping** — message-style toast with avatar + reply action.
- (Clean slide, card stack, undo bar, progress fill, swipe away,
  confetti already covered above.)

Ten progress bar designs (StefBuilds; garbled names read as
candy stripes / battery cells / dot trail):

- **Gradient glow** — fill with glowing gradient tip.
- **Candy stripes** — animated diagonal stripes in the fill.
- **Battery cells** — segmented blocks filling one by one.
- **Dot trail** — dots light up along the track.
- **Ring** — circular progress around a number/icon.
- **Liquid tank** — wavy liquid level rises in a container.
- **Rocket track** — rocket travels the bar leaving a trail.
- **Terminal bar** — monospace [####----] ASCII style.
- **Level up** — XP bar that bursts on level gain.
- **Checklist** — steps check off as progress advances.

## Premium motion details (exact values)

Cheap vs. premium is mostly motion quality. Concrete specs:

- **Button press** — scale to 0.97 on press (~150ms ease-out),
  spring back on release. Canonical press scale everywhere.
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
- **Payment success** — once the server confirms, checkmark draws first, then a small confetti
  burst (~18 pieces) falling under realistic gravity.


Animation implementation details:

- **Entrances start at scale ~0.95–0.97 + opacity 0**, never scale 0;
  buttons press to scale 0.97 (~150ms ease-out).
- **Hover grow ~2%**, not 5% over 300ms — that's too much for hover.
- **Don't double-animate** — if the panel slides in, its links don't
  also animate; the extra motion just feels heavy.
- **Ease by direction** — entering/leaving: ease-out; moving within
  the screen: ease-in-out; never ease-in for entrances.
- **Custom easing curves** over the CSS built-ins, matched to
  direction: cubic-bezier(0.645, 0.045, 0.355, 1) is an ease-in-out
  curve — for on-screen moves, not entrances (entrances ease-out).
- **Only the first tooltip waits** — once one is open, the next shows
  instantly with no animation.
- **Hover flicker fix** — move a child on hover, not the hovered
  element itself, so the hover state doesn't drop.
- **Wrong password shakes** — translateX 0, −10, 10, −6, 6, −3, 0px
  over ~360ms, plus the red state (scoped exception to the 350ms cap).
- **Steppers slide directionally** — next step enters from the
  direction of travel instead of crossfading.
- **Accordion height animates** — `interpolate-size: allow-keywords`
  lets `height: auto` transition smoothly (Chromium-only as of
  Jan 2027; ship a JS/grid-rows fallback for other browsers).
- **Velocity handoff** — flicks/drags release into a spring that
  keeps the release velocity, not a fixed-duration transition;
  carousels resist past either end, then spring back.
- **Arc peak** — things traveling on an arc scale up (~1.3) and grow
  their shadow at the peak.
- **Swap in place** — when replacing one element with another, the
  new one takes the slot immediately (popLayout-style), no gap.
- **Shaky animation fix** — `will-change: transform` is a compositing
  hint: apply just before the animation, remove after. Left on
  permanently it wastes memory and can hurt more than help.
- **Object constancy** — values slide/roll instead of swapping so
  the eye can follow; animate only the digit/part that changed.
- **Natural mapping + snapping** — controls move the way the real
  thing would (older rolls up, younger down) and settle on whole
  values; flicks glide with inertia to a stop.
- **Multimodal feedback** — sound matches what's on screen (each
  value ticking past is seen and heard together).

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


More named transitions (ask by name; reel-coined vocabulary — define
the effect when prompting, don't assume the AI knows the term):

- **Number pop-in** — value scales/pops as it changes.
- **Gooey plus reveal** — + button melts open into its actions.
- **Avatar group hover** — stacked avatars fan out on hover.
- **Card stack hover** — stacked cards spread to preview the deck.
- **Input clear dissolve** — cleared text dissolves rather than
  vanishing.
- **Shimmer text** — light band travels across the text (loading/
  premium states); organic shimmer is the softer, irregular variant.
- **Dropdown morph** — menu morphs out of its trigger button.
- **Checkbox check** — checkmark draws itself in when ticked.
- **Confetti burst** — small celebratory burst on success (after
  server confirmation; see payment success).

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


More showpiece effects (part 4, Charles Liu):

- **Video text mask** — a different video plays inside each headline
  letter on hover.
- **3D scroll character** — hero character rotates fully as you
  scroll.
- **Image stack intro** — photos stack in the center on load, then
  fly out across the screen.
- **Elastic text** — letters nearest the cursor stretch, then snap
  back as it moves on.
- **Particle dispersion** — logo builds from a particle cloud, then
  scatters around the cursor.
- **Hover index** — hovering a list row fills it and its photo
  follows the cursor.
- **3D object trail** — 3D objects pop up behind the cursor and
  shrink away.
- **X-ray hover** — cursor acts as a scope revealing what's inside
  the photo beneath.
- **Rolodex carousel** — projects fan out in 3D and turn with the
  mouse.
- **Pixel storm** — hero pixel ball bursts into a storm on scroll,
  then pulls back together.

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

- [ ] Nothing animates linearly; entrances ease out, UI motion stays at 350ms or less (success tick about 470ms)
- [ ] Search, menus, shortcuts and table actions open instantly; no more than two kinds of micro-interaction on the page
- [ ] Elements animate from their trigger (origin-aware) and can be interrupted mid-flight
- [ ] Press/hover/drag feedback uses the exact specs above, not default fades
- [ ] prefers-reduced-motion turns every effect off, ::before and ::after included; motion never blocks the next input
- [ ] Hover effects also work on keyboard focus; no cursor effects on touch; table and list numbers stay static
