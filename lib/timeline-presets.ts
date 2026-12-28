// Timeline sequence presets — composed, multi-layer starting points for the
// Timeline Creator.
//
// A preset is a *composition*, not a single tween: buildPresetProject() expands
// it into a complete TimelineProject (items + labels) so applying one is a
// single loadProject() call. Recipes are authored in the same
// AnimationConfig / SplitTextConfig shapes the item editor writes and are merged
// over the playground defaults here, so this file stays terse and can never
// drift from the engine's defaults.
//
// Authoring notes (matching how the sequencer consumes items):
//  - The sequencer owns timing: per-item `animation.delay` is stripped, so
//    staging is expressed with `position` (start / afterPrevious / withPrevious /
//    atTime / label) plus `duration`.
//  - `tweenType: "from"` means the listed values are the START state and the
//    item settles into its natural (visible) state.
//  - Text appears from behind `splitTextConfig.mask` rather than sliding across
//    the stage. `customStyles.overflowHidden` does the same for unsplit text.
//  - Lines that belong together share an edge: set `align` and the same `pos.xp`.
//    Lines must fit about 640px, the width of the artboard on a laptop.
//  - Colors use design tokens (`var(--primary)`, `var(--chart-2)`, …) so presets
//    follow the active theme instead of hardcoding palette values.

import type {
  TimelineItem,
  TimelineLabel,
  TimelinePreset,
  TimelinePresetCategory,
  TimelineProject,
} from "@/types/timeline"
import type { AnimationConfig, SplitTextConfig } from "@/types/animation"
import { defaultAnimationConfig, defaultSplitTextConfig } from "@/lib/defaults"
import { CLICK, GLIDE, QUIET, SETTLE, SNAP, spring } from "@/lib/motion-curves"
import { PREMIUM_SEQUENCES } from "@/lib/premium-presets"

export const TIMELINE_PRESET_CATEGORY_LABELS: Record<TimelinePresetCategory, string> = {
  premium: "Premium",
  title: "Title",
  editorial: "Editorial",
  kinetic: "Kinetic",
  broadcast: "Broadcast",
  social: "Social",
  "3d": "3D",
}

export const TIMELINE_PRESET_CATEGORY_ORDER: TimelinePresetCategory[] = [
  "premium",
  "title",
  "editorial",
  "kinetic",
  "broadcast",
  "social",
  "3d",
]

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

type PresetAnimationPatch = TimelinePreset["items"][number]["animation"]

/** Merge a partial recipe over the app defaults. `customStyles` merges deeply. */
function anim(patch: PresetAnimationPatch): AnimationConfig {
  const { customStyles, ...rest } = patch
  const base = clone(defaultAnimationConfig)
  Object.assign(base, rest)
  if (customStyles) base.customStyles = { ...base.customStyles, ...customStyles }
  return base
}

function split(patch?: Partial<SplitTextConfig>): SplitTextConfig {
  return { ...clone(defaultSplitTextConfig), ...(patch ?? {}) }
}

export const TIMELINE_PRESETS: TimelinePreset[] = [
  ...PREMIUM_SEQUENCES,

  // ── Title ───────────────────────────────────────────────────────────────────
  {
    id: "cinematic-title",
    name: "Cinematic Title",
    description: "A wide credit draws in, then the title stands up from the floor.",
    category: "title",
    labels: [{ name: "title", time: 0.6 }],
    items: [
      {
        label: "Eyebrow",
        text: "Texp studio presents",
        animation: { tweenType: "from", opacity: 0, ...GLIDE, customStyles: { fontSize: "base", fontWeight: "medium", letterSpacing: "widest", textTransform: "uppercase", color: QUIET } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0, spread: 0.4 },
        duration: 1.8,
        position: { type: "start" },
        pos: { xp: 0, yp: -19 },
      },
      {
        label: "Title",
        text: "Obsidian",
        animation: { tweenType: "from", rotationX: -95, opacity: 0, transformOrigin: "50% 100%", perspective: 480, ...SETTLE, customStyles: { fontSize: "8xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "tight", textTransform: "uppercase" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.07, staggerFrom: "center" },
        duration: 1.6,
        position: { type: "label", label: "title", offset: 0 },
        pos: { xp: 0, yp: 0 },
      },
      {
        label: "Subtitle",
        text: "A study in motion",
        animation: { tweenType: "from", y: 22, opacity: 0, filter: { type: "blur", value: 9 }, ...SETTLE, customStyles: { fontSize: "2xl", fontWeight: "light", letterSpacing: "wide" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.13 },
        duration: 1.3,
        position: { type: "afterPrevious", offset: -0.6 },
        pos: { xp: 0, yp: 19 },
      },
    ],
  },

  // ── Editorial ───────────────────────────────────────────────────────────────
  {
    id: "editorial-stack",
    name: "Editorial Stack",
    description: "Three serif lines straighten up along a strict left margin.",
    category: "editorial",
    items: [
      {
        label: "Index",
        text: "01 Feature",
        animation: { tweenType: "from", y: "110%", ...SETTLE, customStyles: { fontSize: "base", fontWeight: "medium", letterSpacing: "widest", textTransform: "uppercase", color: QUIET } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.12, mask: true },
        duration: 0.9,
        position: { type: "start" },
        pos: { xp: -40, yp: -31 },
        align: "left",
      },
      ...(["Designed in silence", "Built for motion", "Felt in an instant"] as const).map((text, i): TimelinePreset["items"][number] => ({
        label: `Line ${i + 1}`,
        text,
        animation: { tweenType: "from", y: "120%", rotation: 10, transformOrigin: "0% 100%", ...SETTLE, customStyles: { fontFamily: "sourceSerif4", fontSize: "6xl", fontWeight: "medium", letterSpacing: "tight", lineHeight: "tight" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.09, mask: true },
        duration: 1.3,
        position: { type: "withPrevious", offset: i === 0 ? 0.25 : 0.3 },
        pos: { xp: -40, yp: -13 + i * 17 },
        align: "left",
      })),
    ],
  },
  {
    id: "pull-quote",
    name: "Pull Quote",
    description: "A quote comes into focus word by word, then signs itself.",
    category: "editorial",
    items: [
      {
        label: "Quote",
        text: "Motion is the message.",
        animation: { tweenType: "from", y: 14, scale: 1.12, opacity: 0, filter: { type: "blur", value: 18 }, ...SETTLE, customStyles: { fontFamily: "dmSerif", fontSize: "6xl", fontWeight: "normal", lineHeight: "tight" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.28 },
        duration: 1.7,
        position: { type: "start" },
        pos: { xp: 0, yp: -6 },
      },
      {
        label: "Attribution",
        text: "Texp design notes",
        animation: { tweenType: "from", y: "115%", ...SETTLE, customStyles: { fontSize: "lg", fontWeight: "medium", color: QUIET } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.08, mask: true },
        duration: 1,
        position: { type: "afterPrevious", offset: -0.5 },
        pos: { xp: 0, yp: 24 },
      },
    ],
  },

  // ── Kinetic ─────────────────────────────────────────────────────────────────
  {
    id: "kinetic-cascade",
    name: "Kinetic Cascade",
    description: "One word from the left, one from the right, one straight at you.",
    category: "kinetic",
    items: [
      {
        label: "From the left",
        text: "Kinetic",
        animation: { tweenType: "from", x: -240, skewX: 40, opacity: 0, filter: { type: "blur", value: 7 }, transformOrigin: "50% 100%", ...GLIDE, customStyles: { fontSize: "8xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "none", textTransform: "uppercase" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.028, staggerFrom: "end" },
        duration: 0.95,
        position: { type: "start" },
        pos: { xp: 0, yp: -20 },
      },
      {
        label: "From the right",
        text: "Type",
        animation: { tweenType: "from", x: 240, skewX: -40, opacity: 0, filter: { type: "blur", value: 7 }, transformOrigin: "50% 100%", ...GLIDE, customStyles: { fontSize: "8xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "none", textTransform: "uppercase", color: "var(--primary)" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.028, staggerFrom: "start" },
        duration: 0.95,
        position: { type: "withPrevious", offset: 0.26 },
        pos: { xp: 0, yp: 0 },
      },
      {
        label: "Head on",
        text: "System",
        animation: { tweenType: "from", scale: 3.2, opacity: 0, filter: { type: "blur", value: 8 }, ...SETTLE, customStyles: { fontSize: "8xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "none", textTransform: "uppercase" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.04, staggerFrom: "center" },
        duration: 1,
        position: { type: "withPrevious", offset: 0.3 },
        pos: { xp: 0, yp: 20 },
      },
    ],
  },
  {
    id: "velocity-whip",
    name: "Velocity Whip",
    description: "Words shot out of a slot, each one quicker than the last.",
    category: "kinetic",
    items: (["Fast", "Forward", "Motion"] as const).map((text, i): TimelinePreset["items"][number] => ({
      label: text,
      text,
      animation: { tweenType: "from", x: "-104%", skewX: 32, transformOrigin: "0% 100%", ...GLIDE, customStyles: { fontFamily: "exo2", fontSize: "8xl", fontWeight: "black", letterSpacing: "tight", lineHeight: "none", textTransform: "uppercase" } },
      splitTextConfig: { enabled: true, type: "words", stagger: 0, mask: true },
      duration: 1.1 - i * 0.2,
      position: i === 0 ? { type: "start" } : { type: "withPrevious", offset: 0.3 - i * 0.06 },
      pos: { xp: -40 + i * 7, yp: -20 + i * 20 },
      align: "left",
    })),
  },
  {
    id: "pendulum-swing",
    name: "Pendulum",
    description: "A heavy word hangs from one corner and swings itself still.",
    category: "kinetic",
    items: [
      {
        label: "Swing",
        text: "Swing",
        animation: { tweenType: "from", rotation: 78, opacity: 0, transformOrigin: "0% 0%", ...spring(0.66), customStyles: { fontSize: "9xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "none" } },
        splitTextConfig: { enabled: false },
        duration: 2.8,
        position: { type: "start" },
        pos: { xp: 0, yp: -10 },
      },
      {
        label: "Caption",
        text: "Grace in motion",
        animation: { tweenType: "from", opacity: 0, ...GLIDE, customStyles: { fontSize: "2xl", fontWeight: "normal", color: QUIET } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0, spread: 0.35 },
        duration: 1.8,
        position: { type: "withPrevious", offset: 0.9 },
        pos: { xp: 0, yp: 22 },
      },
    ],
  },

  // ── Broadcast ───────────────────────────────────────────────────────────────
  {
    id: "broadcast-lower-third",
    name: "Broadcast Lower Third",
    description: "A live tag slides out and the headline builds beneath it.",
    category: "broadcast",
    items: [
      {
        label: "Tag",
        text: "\u00A0\u00A0Live\u00A0\u00A0",
        animation: { tweenType: "from", x: "-102%", ...GLIDE, customStyles: { fontSize: "lg", fontWeight: "bold", letterSpacing: "wide", textTransform: "uppercase", background: "var(--primary)", color: "var(--primary-foreground)", overflowHidden: true } },
        splitTextConfig: { enabled: false },
        duration: 0.8,
        position: { type: "start" },
        pos: { xp: -42, yp: 13 },
        align: "left",
      },
      {
        label: "Headline",
        text: "Motion ships today",
        animation: { tweenType: "from", y: "110%", ...SETTLE, customStyles: { fontSize: "5xl", fontWeight: "bold", letterSpacing: "tight", lineHeight: "tight" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.08, mask: true },
        duration: 1,
        position: { type: "withPrevious", offset: 0.2 },
        pos: { xp: -42, yp: 25 },
        align: "left",
      },
      {
        label: "Detail",
        text: "Reporting from the timeline",
        animation: { tweenType: "from", y: "110%", ...SETTLE, customStyles: { fontSize: "xl", fontWeight: "normal", color: QUIET } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.05, mask: true },
        duration: 0.9,
        position: { type: "withPrevious", offset: 0.35 },
        pos: { xp: -42, yp: 36 },
        align: "left",
      },
    ],
  },
  {
    id: "terminal-boot",
    name: "Terminal Boot",
    description: "Typed at a real pace, down to the prompt that waits for you.",
    category: "broadcast",
    labels: [{ name: "boot", time: 0 }],
    items: [
      ...([
        ["Command", "$ texp init --timeline", undefined, 0.055, 0],
        ["Compile", "> compiling sequences", QUIET, 0.022, 0.35],
        ["Ready", "✓ ready in 1.2s", "var(--primary)", 0.022, 0.55],
      ] as const).map(([label, text, color, stagger, offset], i): TimelinePreset["items"][number] => ({
        label,
        text,
        // A terminal has no easing: characters are simply there
        animation: { tweenType: "from", opacity: 0, ease: "none", customStyles: { fontFamily: "jetbrainsMono", fontSize: "2xl", fontWeight: "normal", ...(color ? { color } : {}) } },
        splitTextConfig: { enabled: true, type: "chars", stagger },
        duration: 0.03,
        position: i === 0 ? { type: "start" } : { type: "afterPrevious", offset },
        pos: { xp: -36, yp: -18 + i * 11 },
        align: "left",
      })),
      {
        label: "Prompt",
        text: "$",
        animation: { tweenType: "from", opacity: 0, ease: "none", customStyles: { fontFamily: "jetbrainsMono", fontSize: "2xl", fontWeight: "normal" } },
        splitTextConfig: { enabled: false },
        duration: 0.03,
        position: { type: "afterPrevious", offset: 0.15 },
        pos: { xp: -36, yp: 15 },
        align: "left",
      },
      {
        label: "Cursor",
        // Two fixed-width spaces stand in for "$ ", so the block sits right after it
        text: "\u00A0\u00A0▌",
        animation: { tweenType: "from", opacity: 0, ...SNAP, repeat: 6, yoyo: true, customStyles: { fontFamily: "jetbrainsMono", fontSize: "2xl", fontWeight: "normal" } },
        splitTextConfig: { enabled: false },
        duration: 0.32,
        position: { type: "withPrevious", offset: 0 },
        pos: { xp: -36, yp: 15 },
        align: "left",
      },
    ],
  },
  {
    id: "glitch-broadcast",
    name: "Glitch Broadcast",
    description: "Colour channels tear apart, twitch, and almost line up again.",
    category: "broadcast",
    items: [
      ...([
        ["Cyan channel", "var(--chart-2)", -1],
        ["Magenta channel", "var(--chart-4)", 1],
      ] as const).map(([label, color, side], i): TimelinePreset["items"][number] => ({
        label,
        text: "Signal lost",
        animation: { tweenType: "from", x: 34 * side, skewX: 24 * side, opacity: 0.35, ...SNAP, repeat: 4, yoyo: true, customStyles: { fontSize: "7xl", fontWeight: "black", letterSpacing: "tight", lineHeight: "none", textTransform: "uppercase", color } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.05, staggerFrom: side < 0 ? "start" : "end" },
        duration: 0.24,
        position: i === 0 ? { type: "start" } : { type: "withPrevious", offset: 0.04 },
        pos: { xp: 0.55 * side, yp: -4 + 0.35 * side },
      })),
      {
        label: "Signal",
        text: "Signal lost",
        animation: { tweenType: "from", x: "70%", skewX: 50, opacity: 0, ...SNAP, customStyles: { fontSize: "7xl", fontWeight: "black", letterSpacing: "tight", lineHeight: "none", textTransform: "uppercase" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.035, staggerFrom: "random" },
        duration: 0.4,
        position: { type: "withPrevious", offset: 0.1 },
        pos: { xp: 0, yp: -4 },
      },
      {
        label: "Status",
        text: "reconnecting...",
        animation: { tweenType: "from", opacity: 0, ease: "none", customStyles: { fontFamily: "jetbrainsMono", fontSize: "xl", fontWeight: "normal", color: QUIET } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.06 },
        duration: 0.03,
        position: { type: "atTime", time: 1.3 },
        pos: { xp: 0, yp: 15 },
      },
    ],
  },

  // ── Social ──────────────────────────────────────────────────────────────────
  {
    id: "punch-in",
    name: "Punch In",
    description: "Two words land like a stamp, with nothing left to add.",
    category: "social",
    items: [
      {
        label: "Kicker",
        text: "New drop",
        animation: { tweenType: "from", y: "110%", ...GLIDE, customStyles: { fontFamily: "outfit", fontSize: "2xl", fontWeight: "bold", color: "var(--primary)" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.08, mask: true },
        duration: 0.7,
        position: { type: "start" },
        pos: { xp: 0, yp: -20 },
      },
      {
        label: "Punch",
        text: "Move fast",
        animation: { tweenType: "from", scale: 3.4, rotation: -10, opacity: 0, filter: { type: "blur", value: 6 }, ...CLICK, customStyles: { fontFamily: "outfit", fontSize: "8xl", fontWeight: "black", letterSpacing: "tight", lineHeight: "none" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.24 },
        duration: 0.6,
        position: { type: "withPrevious", offset: 0.3 },
        pos: { xp: 0, yp: 0 },
      },
      {
        label: "Tail",
        text: "No easing back",
        animation: { tweenType: "from", y: "115%", ...SETTLE, customStyles: { fontFamily: "outfit", fontSize: "2xl", fontWeight: "normal" } },
        splitTextConfig: { enabled: true, type: "words", stagger: 0.07, mask: true },
        duration: 0.9,
        position: { type: "afterPrevious", offset: 0.05 },
        pos: { xp: 0, yp: 20 },
      },
    ],
  },
  {
    id: "caption-stack",
    name: "Caption Stack",
    description: "Short-form captions that spring up on the beat.",
    category: "social",
    items: (["Wait for it…", "This changes everything", "Watch it loop"] as const).map((text, i): TimelinePreset["items"][number] => ({
      label: `Caption ${i + 1}`,
      text,
      animation: { tweenType: "from", scale: 0, rotation: i === 1 ? 8 : -8, opacity: 0, transformOrigin: "50% 100%", ...spring(0.45), customStyles: { fontFamily: "montserrat", fontSize: "5xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "tight", ...(i === 1 ? { color: "var(--primary)" } : {}) } },
      splitTextConfig: { enabled: true, type: "words", stagger: 0.1 },
      duration: 0.8,
      position: i === 0 ? { type: "start" } : { type: "withPrevious", offset: 0.75 },
      pos: { xp: 0, yp: -17 + i * 17 },
    })),
  },
  {
    id: "bounce-drop",
    name: "Bounce Drop",
    description: "Round letters fall from the top, hit the ground and bounce.",
    category: "social",
    items: [
      {
        label: "Drop",
        text: "Drop it",
        animation: { tweenType: "from", y: "-260%", rotation: -14, opacity: 0, transformOrigin: "50% 100%", ease: "bounce.out", customStyles: { fontFamily: "fredoka", fontSize: "9xl", fontWeight: "bold", letterSpacing: "tight", lineHeight: "none" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.08, staggerFrom: "edges" },
        duration: 1.2,
        position: { type: "start" },
        pos: { xp: 0, yp: -2 },
      },
      {
        label: "Sign-off",
        text: "Out now",
        animation: { tweenType: "from", scale: 0, opacity: 0, transformOrigin: "50% 100%", ...spring(0.5), customStyles: { fontFamily: "fredoka", fontSize: "3xl", fontWeight: "medium", color: "var(--primary)" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.035 },
        duration: 0.9,
        position: { type: "afterPrevious", offset: -0.25 },
        pos: { xp: 0, yp: 22 },
      },
    ],
  },

  // ── 3D ──────────────────────────────────────────────────────────────────────
  {
    id: "depth-flip",
    name: "Depth Flip",
    description: "One word opens like a door, the other drops like a hatch.",
    category: "3d",
    items: [
      {
        label: "Door",
        text: "Depth",
        animation: { tweenType: "from", rotationY: -115, opacity: 0, transformOrigin: "0% 50%", perspective: 420, ...SETTLE, customStyles: { fontFamily: "urbanist", fontSize: "9xl", fontWeight: "black", letterSpacing: "tighter", lineHeight: "none" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.09 },
        duration: 1.4,
        position: { type: "start" },
        pos: { xp: 0, yp: -11 },
      },
      {
        label: "Hatch",
        text: "Perception",
        animation: { tweenType: "from", rotationX: 105, opacity: 0, transformOrigin: "50% 0%", perspective: 340, ...CLICK, customStyles: { fontFamily: "urbanist", fontSize: "6xl", fontWeight: "medium", letterSpacing: "wide", lineHeight: "none" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.05, staggerFrom: "center" },
        duration: 0.9,
        position: { type: "withPrevious", offset: 0.65 },
        pos: { xp: 0, yp: 14 },
      },
    ],
  },
  {
    id: "orbit-in",
    name: "Orbit In",
    description: "Letters whirl out of one point, then the caption drifts wide and closes.",
    category: "3d",
    items: [
      {
        label: "Orbit",
        text: "orbit",
        animation: { tweenType: "from", scale: 0.15, rotation: 300, rotationY: 60, opacity: 0, perspective: 500, ...SETTLE, customStyles: { fontFamily: "comfortaa", fontSize: "9xl", fontWeight: "bold", lineHeight: "none" } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0.09, staggerFrom: "center", spread: -0.6 },
        duration: 1.9,
        position: { type: "start" },
        pos: { xp: 0, yp: -7 },
      },
      {
        label: "Caption",
        text: "Everything revolves",
        animation: { tweenType: "from", opacity: 0, ...GLIDE, customStyles: { fontFamily: "comfortaa", fontSize: "2xl", fontWeight: "normal", color: QUIET } },
        splitTextConfig: { enabled: true, type: "chars", stagger: 0, spread: 0.45 },
        duration: 1.7,
        position: { type: "withPrevious", offset: 0.9 },
        pos: { xp: 0, yp: 21 },
      },
    ],
  },
]

/**
 * Expands a preset into a loadable TimelineProject. Items are returned complete
 * (full AnimationConfig + SplitTextConfig) so `loadProject()` can accept the
 * result directly and its sanitizer has nothing to patch up.
 */
export function buildPresetProject(preset: TimelinePreset): TimelineProject {
  const total = preset.items.length

  const items: TimelineItem[] = preset.items.map((entry, index) => ({
    id: `tl-item-${preset.id}-${index}`,
    label: entry.label,
    text: entry.text,
    animation: anim(entry.animation),
    splitTextConfig: split(entry.splitTextConfig),
    duration: entry.duration,
    position: entry.position,
    ease: entry.ease,
    ...(entry.align ? { align: entry.align } : {}),
    order: index,
    pos:
      entry.pos ??
      (total <= 1
        ? { xp: 0, yp: 0 }
        : { xp: 0, yp: Math.round((((index + 0.5) / total) * 72 - 36) * 100) / 100 }),
  }))

  const labels: TimelineLabel[] = (preset.labels ?? []).map((label, index) => ({
    id: `tl-label-${preset.id}-${index}`,
    name: label.name,
    time: label.time,
  }))

  return {
    id: `tl-project-${preset.id}`,
    name: preset.name,
    items,
    labels,
    repeat: 0,
    repeatDelay: 0,
    yoyo: false,
    totalDuration: 0,
  }
}
