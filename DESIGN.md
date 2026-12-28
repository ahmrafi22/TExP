# DESIGN.md - TExP

## Context (from discovery)

- Artifact type: SaaS application (local-first studio) with a library home
- Positioning: technical, utilitarian
- Audience: motion designers and front-end engineers who need production GSAP text animation | Primary action: open a project, shape the motion, export code
- Adjectives: precise, dense, quiet, instrument-like, acid
- Visual word translations: precise -> mono readouts and tabular numerals; dense -> editor chrome, air only on the library; quiet -> graphite surfaces; instrument-like -> one live signal; acid -> lime only for play, selection, focus, and the active filter
- Aesthetic essence (3 words): obsidian instrument panel
- Single-minded proposition: a bench for GSAP text, not a marketing site
- References: admire Linear (command menu, saved work, low chrome) and Figma (library then editor); avoid generic SaaS heroes, indigo gradients, and fake accounts
- Mode: both | Density: dense in the studio, balanced in the library
- Constraints: Next.js 16, React 19, Tailwind v4, existing OKLCH tokens in `app/globals.css`. No cloud accounts. Projects stay in `localStorage`.

## Aesthetic

- Direction: Obsidian Instrument, already in `app/globals.css`
- Defining trait: graphite surfaces, type does the hierarchy, lime is a status light
- Signature move: presets perform their own names. Hover or focus a preset and its label plays the real recipe through the canvas engine, so the product is its own illustration. Lime stays a status light: live, selected, focused, playing

## Typography

- Display and body: Archivo, Google Fonts, OFL. Wired as `--font-sans`.
- Mono: JetBrains Mono, OFL. Wired as `--font-mono`. Used for version, save state, durations, shortcut keys, and kind labels.
- Scale: the studio stays at 11-14px chrome with a 16px library title. Do not introduce a third family for marketing headlines.
- Weights: 400 body, 500-600 labels, 700 rare. Measure on the library intro stays under 65ch.

## Color

- Strategy: cool graphite plus one acid lime. The indigo/violet band is off-limits. Tokens are OKLCH in `:root` and `.dark`. Components use semantic names only.
- Distribution: 60 neutral surface, 30 graphite structure, 10 lime.
- Palette (role -> OKLCH, dark mode is the primary instrument):
  - bg: `oklch(0.148 0.006 260)`
  - surface / card: `oklch(0.185 0.007 260)`
  - popover: `oklch(0.215 0.008 260)`
  - fg: `oklch(0.95 0.004 140)`
  - muted fg: `oklch(0.70 0.010 260)`
  - border: `oklch(0.29 0.008 260)`
  - accent fill: `oklch(0.87 0.20 128)`
  - accent ink: `oklch(0.18 0.03 145)`
  - focus ring: same lime as the accent fill on dark
  - warning: `oklch(0.80 0.14 85)` (light mode `oklch(0.54 0.12 70)`, dark enough to read as text)
  - error: `oklch(0.66 0.19 26)`
- Light mode is cool paper (`oklch(0.973 0.004 255)`) with the same lime role, slightly deepened for the focus ring (`oklch(0.52 0.14 138)`).
- Logo is `currentColor` and stays black on light, white on dark. Never lime.

## Spacing, radius, shadow

- Spacing base: 4px. Studio groups are tight (8-12px). Library sections separate with a border, not a big gap.
- Radius: 6px controls (`--radius`), 10px containers. The transport pill is the one full pill.
- Depth: four physical planes, each a utility in `globals.css`. Never invent a fifth or restyle one locally.
  - `well`, recessed: sliders, inputs, segmented tracks, chips, lanes, the stage
  - panel, flat: header, sidebars, inspector, dock
  - `key`, raised: anything you press. It travels down on press instead of shrinking
  - `float-plane`, lifted: transport, menus, tooltips, dialogs, toasts
- `key-primary` (lime, with a visible lower lip) is the one main action on screen. `key-ink` is the strong neutral, used for Get code.

## Layout and composition

- Grid: a labelled rail with its panel (352px), the full-bleed stage, and a 340px inspector. Text and Timeline use the same three columns, and the Play key sits in the same place in both.
- Spacing rhythm: tight inside a row, a single border between rows.
- Signature layout move: the canvas is full-bleed with the mode switch pinned to the header center.
- Density: dense. Text is 11px or larger; only shortcut keys and ruler ticks go to 10px.

## Components and states

- One component per job. Don't hand-roll these: `Segmented` (pick one), `Section` (inspector group), `PanelHeader`, `EmptyState`, `IconButton` / `Tip` / `Kbd`, `PlayKey` / `Scrubber` / `TimeReadout`, `MotionButton`.
- Headings are sentence case Archivo. Mono is for values, times, code and shortcut keys, never for titles.
- A lime dot beside a section title means it was changed, and a reset appears with it.
- Destructive actions happen at once and offer Undo in a toast (reset, delete track, replace sequence). No confirmation dialogs.
- Labels say what happens, not the underlying value: Once / Repeat / Forever instead of -1, "Follows theme" instead of `auto`.
- Project rows are links with a separate actions menu. Hover washes the row. Focus uses the global `:focus-visible` ring.
- Save status is the word Saving, Saved, or Not saved. Color is not the only signal.
- Empty library explains that work stays in the browser and offers New text and New sequence.
- Opening a studio project shows a quiet "Opening project" state until the document is hydrated, so the canvas never flashes the default tween.
- Command menu (Ctrl/Cmd K) covers create, save, play, export, presets, sequences, theme, and shortcuts.
- Dialogs keep a title. Delete uses an alert dialog with Keep and Delete.

## Motion

- UI motion stays on the existing tokens: 150 / 200 / 300ms, ease-out. Every segmented control slides its key.
- Auto replays the canvas when a motion setting changes. It is on by default and remembered.
- Public pages (`/effects`) use the same planes and controls as the studio. Their imagery is the effects themselves, performing; no screenshots or stock art.
- Link-preview cards come from `lib/social-image.tsx`: the name in Archivo, settled on the left and still arriving, in lime, on the right.
- The landing page is the product, not a picture of it. The headline is a stack of copies: its thickness at rest, a lime motion trail when it plays, and draggable like a playhead. Below it, a working studio pulled apart in depth comes together on scroll, and every bento tile is a live demo. A tile that only illustrates something doesn't belong there.
- The details carry one technical drawing each (`details-art.tsx`), built from real type, curves and frame sizes. Scroll poses them through `--d`; lime marks the one live part.
- Scroll drives position directly, with no added smoothing and no pinning. Content is never hidden until it animates in.
- UI springs don't bounce. Bounce belongs to the effects themselves.
- At rest the sequencer parks its playhead at the end, so the finished composition is visible and can be arranged.
- Do not animate the library list.
- `prefers-reduced-motion: reduce` in `globals.css` collapses animation and transition duration.

## Iconography

- Lucide, 16px in chrome, one stroke. Icons sit beside labels on primary actions. Kind is also written out (Text, Timeline).

## Imagery

- No stock photography, blobs, or generated scenes. The product surface is the imagery.

## Dark mode

- Designed as an elevation ramp: background, card, popover get lighter as they come forward. Not an inversion of the light theme. Accent stays acid and is not a glow.

## Accessibility

- Target: WCAG 2.2 AA as a floor.
- Global `:focus-visible` outline uses `--ring`.
- Icon-only buttons have accessible names (library actions, theme, tour, panels).
- Search field has a visible or screen-reader label.
- Shortcut help is available from the header and from `?`.
- Delete is confirmed. The command menu has a title and description.

## Slop audit

- No Inter/Roboto as the UI face. Archivo and JetBrains Mono stay.
- No purple gradient, no gradient text, no three feature cards, no testimonials, no fake billing or login.
- No glassmorphism. The one see-through surface is the public header (`glass-bar`), because the page moves under it; it turns solid for people who ask for less transparency. No stacked hairline-plus-diffuse-shadow on list rows.
- Checked against the library and the studio header. The editor controls were already on this system and were left in place.

## Changelog

- 2026-12-28: Rebuilt the hero around the headline: two lines at full width, echoes that trail each effect, a ruler to scrub it. The studio below waits until it is scrolled to.
- 2026-12-28: Added the landing page at `/` and moved the studio to `/studio`. Large type tightens as it grows (-0.055em on the headline), tile edges near the pointer catch light, and lime still only marks what is live or the one main action.
- 2026-12-28: Added the visitor's own presets. They sit above the built-in ones under "Mine", saving under the same name replaces, and deleting offers Undo.
- 2026-12-28: Reworked the 14 original sequences: a typeface and layout of its own for each, supporting text no smaller than 16px, and lines that share a margin really aligned to it. Sequence type now scales with its stage.
- 2026-12-28: Reworked the 27 original presets with the same masks, depth, pivots and easing, one idea each. Distances are relative to the text size where they can be. Plain effects stay plain: Typewriter still just types.
- 2026-12-28: Added the Premium preset set. A premium preset has one idea you can describe in a sentence, comes out from behind a mask or turns on a hinge rather than just fading, uses hand-drawn easing, and is never blank for its first third.
- 2026-12-28: Added autosave with recent work, share links, video export, export triggers and the public effects pages. Work lives in this browser under one autosaved session plus the last eight set aside; there is still no project library screen.
- 2026-12-28: Added the depth planes, shared control components, performing presets, auto-replay, scrubbing in Text mode and undo toasts. The project library described in parts of this file is still planned, not built.
- 2026-12-04: Recorded the existing Obsidian Instrument system and the library / studio product structure (local projects, autosave, command menu).
