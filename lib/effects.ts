import type { AnimationConfig, SplitTextConfig } from "@/types/animation"
import { documentFromPreset, type SharedDocument } from "@/lib/document"
import { ANIMATION_PRESETS, PRESET_CATEGORIES } from "@/lib/presets"
import { TIMELINE_PRESETS, TIMELINE_PRESET_CATEGORY_LABELS, buildPresetProject } from "@/lib/timeline-presets"
import { computeLayout, itemFullDuration } from "@/utils/timeline-builder"

// The public catalogue: every preset as a page of its own.

export interface Effect {
  slug: string
  name: string
  description: string
  kind: "text" | "sequence"
  category: string
  /** Opens this effect in the studio. */
  studioHref: string
}

const textEffects: Effect[] = ANIMATION_PRESETS.map((p) => ({
  slug: p.id,
  name: p.name,
  description: p.description,
  kind: "text",
  category: PRESET_CATEGORIES.find((c) => c.id === p.category)?.label ?? p.category,
  studioHref: `/studio#p=${p.id}`,
}))

const sequences: Effect[] = TIMELINE_PRESETS.map((p) => ({
  slug: `${p.id}-sequence`,
  name: p.name,
  description: p.description,
  kind: "sequence",
  category: TIMELINE_PRESET_CATEGORY_LABELS[p.category],
  studioHref: `/studio#t=${p.id}`,
}))

export const EFFECTS: Effect[] = [...textEffects, ...sequences]

export const findEffect = (slug: string) => EFFECTS.find((e) => e.slug === slug)

export function effectDocument(effect: Effect): SharedDocument {
  if (effect.kind === "text") return { mode: "text", text: documentFromPreset(effect.slug, "Make it move")! }
  const preset = TIMELINE_PRESETS.find((p) => `${p.id}-sequence` === effect.slug)!
  return { mode: "timeline", timeline: buildPresetProject(preset) }
}

// ── Plain-language descriptions ───────────────────────────────────────────────

const PIECE = { chars: "letter", words: "word", lines: "line" } as const
const ORDER = {
  start: "in reading order",
  end: "from the last one back to the first",
  center: "outward from the centre",
  edges: "inward from both edges",
  random: "in random order",
} as const

const list = (parts: string[]) => (parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`)
/** "100px", or in terms of the piece itself: "its own height", "1.7 times its height". */
function amount(v: number | string, size: "height" | "width"): string {
  if (typeof v === "number") return `${Math.abs(v)}px`
  const times = Math.abs(parseFloat(v)) / 100
  if (times < 0.7) return `about half its ${size}`
  return times < 1.35 ? `its own ${size}` : `${times} times its ${size}`
}
const sign = (v: number | string) => (typeof v === "string" ? parseFloat(v) : v)

type Pose = Partial<Pick<AnimationConfig, "x" | "y" | "scale" | "rotation" | "rotationX" | "rotationY" | "skewX" | "skewY" | "opacity" | "filter">>

function describePose(p: Pose): string {
  const parts: string[] = []
  if (p.y && sign(p.y)) parts.push(`${amount(p.y, "height")} ${sign(p.y) < 0 ? "higher" : "lower"}`)
  if (p.x && sign(p.x)) parts.push(`${amount(p.x, "width")} to the ${sign(p.x) < 0 ? "left" : "right"}`)
  if (p.scale !== undefined && p.scale !== 1) parts.push(p.scale === 0 ? "shrunk to nothing" : `at ${Math.round(p.scale * 100)}% size`)
  if (p.rotation) parts.push(`turned ${Math.abs(p.rotation)}°`)
  if (p.rotationX) parts.push(`tipped ${Math.abs(p.rotationX)}° in 3D`)
  if (p.rotationY) parts.push(`swung ${Math.abs(p.rotationY)}° in 3D`)
  if (p.skewX || p.skewY) parts.push(`slanted ${Math.abs(p.skewX || p.skewY || 0)}°`)
  if (p.filter && p.filter.value > 0 && p.filter.type === "blur") parts.push("blurred")
  if (p.opacity !== undefined && p.opacity < 1) parts.push(p.opacity === 0 ? "invisible" : `at ${Math.round(p.opacity * 100)}% opacity`)
  return list(parts)
}

function describeText(config: AnimationConfig, split: SplitTextConfig): string {
  const subject = split.enabled ? `Each ${PIECE[split.type]}` : "The text"
  const spread = split.enabled && split.type !== "lines" ? split.spread : 0
  const hinge = { "50% 0%": "top edge", "50% 100%": "bottom edge", "0% 50%": "left edge", "100% 50%": "right edge", "0% 0%": "top left corner", "100% 0%": "top right corner", "0% 100%": "bottom left corner", "100% 100%": "bottom right corner" }[config.transformOrigin]
  const turns = config.rotation || config.rotationX || config.rotationY || config.fromValues?.rotationX || config.fromValues?.rotationY
  const seconds = `${config.duration} ${config.duration === 1 ? "second" : "seconds"}`
  const ease = config.ease === "custom" ? (config.customEase?.type === "spring" ? "on a real spring" : "on a hand-drawn curve") : config.ease === "none" ? "at an even speed" : `with the ${config.ease} ease`
  const sentences: string[] = []
  if (config.tweenType === "to") {
    sentences.push(`${subject} moves until it is ${describePose(config) || "settled"}, over ${seconds} ${ease}.`)
  } else {
    const start = describePose(config.tweenType === "fromTo" ? (config.fromValues ?? {}) : config)
    const place = spread > 0 ? "spaced wide apart" : spread < 0 ? "piled up in the middle" : ""
    sentences.push(`${subject} starts ${list([place, start].filter(Boolean)) || "in place"}, then settles over ${seconds} ${ease}.`)
  }
  if (split.enabled && split.mask) sentences.push(`Its own mask hides it until it slides into view.`)
  if (turns && hinge) sentences.push(`It turns on its ${hinge}${config.perspective > 0 ? ", in real perspective" : ""}.`)
  if (split.enabled && split.stagger > 0) sentences.push(`A new one sets off every ${split.stagger} seconds, ${ORDER[split.staggerFrom]}.`)
  if (config.repeat < 0) sentences.push(`It loops forever${config.yoyo ? ", back and forth" : ""}.`)
  else if (config.repeat > 0) sentences.push(`It plays ${config.repeat + 1} times${config.yoyo ? ", back and forth" : ""}.`)
  return sentences.join(" ")
}

/** What it does, in words. Read by people and by search engines. */
export function describeEffect(doc: SharedDocument): string {
  if (doc.mode === "text") return describeText(doc.text.animationConfig, doc.text.splitTextConfig)
  const tracks = doc.timeline.items
  const total = computeLayout(doc.timeline).totalDuration
  return `A ${total.toFixed(1)} second sequence of ${tracks.length} lines on one GSAP timeline: ${list(tracks.map((t) => t.label.toLowerCase()))}. Each line has its own text, type and timing.`
}

export function effectFacts(doc: SharedDocument): [string, string][] {
  if (doc.mode === "timeline") {
    return [
      ["Length", `${computeLayout(doc.timeline).totalDuration.toFixed(1)}s`],
      ["Lines", `${doc.timeline.items.length}`],
    ]
  }
  const { text, animationConfig: config, splitTextConfig } = doc.text
  const total = itemFullDuration({ text, duration: config.duration, animation: config, splitTextConfig })
  return [
    ["Length", Number.isFinite(total) ? `${total.toFixed(1)}s` : "Loops"],
    ["Ease", config.ease === "custom" ? (config.customEase?.type === "spring" ? "Spring" : "Hand-drawn") : config.ease === "none" ? "Even" : config.ease],
    ["Split", splitTextConfig.enabled ? `By ${PIECE[splitTextConfig.type]}` : "None"],
    ...(splitTextConfig.enabled && splitTextConfig.stagger > 0 ? [["Stagger", `${splitTextConfig.stagger}s`] as [string, string]] : []),
  ]
}
