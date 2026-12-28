import type { AnimationConfig, BackgroundConfig, HistoryEntry, SplitTextConfig } from "@/types/animation"

export type HistorySnapshot = HistoryEntry["state"]

export interface HistoryChange {
  path: string
  label: string
  from: string
  to: string
}

const STYLE_LABELS: Record<string, string> = {
  fontSize: "Size",
  fontFamily: "Font",
  fontWeight: "Weight",
  letterSpacing: "Tracking",
  lineHeight: "Leading",
  color: "Color",
  background: "Text fill",
  textTransform: "Case",
  textDecoration: "Decoration",
  overflowHidden: "Clip text",
  containerOverflow: "Clip artboard",
}

function same(a: unknown, b: unknown) {
  if (Object.is(a, b)) return true
  if (typeof a === "object" || typeof b === "object") {
    return JSON.stringify(a) === JSON.stringify(b)
  }
  return false
}

function num(value: unknown, suffix = "") {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value ?? "—")
  const rounded = Math.round(value * 1000) / 1000
  return `${rounded}${suffix}`
}

function clip(value: string, max = 22) {
  const clean = value.replace(/\s+/g, " ").trim()
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean
}

function quote(value: unknown) {
  return `"${clip(String(value ?? ""))}"`
}

function onOff(value: unknown) {
  return value ? "on" : "off"
}

function offsetText(value: unknown) {
  if (typeof value === "string") return value
  return num(value)
}

function filterText(filter: { type?: string; value?: number } | undefined) {
  if (!filter) return "none"
  const unit = filter.type === "blur" ? "px" : "%"
  return `${filter.type ?? "blur"} ${num(filter.value ?? 0, unit)}`
}

function curveText(config: AnimationConfig) {
  const spec = config.customEase
  if (!spec || spec.type === "spring") return "spring"
  if (spec.type === "easing" && Array.isArray(spec.ease)) {
    return spec.ease.map((n) => num(n)).join(" ")
  }
  return config.ease
}

function add(
  changes: HistoryChange[],
  path: string,
  label: string,
  before: unknown,
  after: unknown,
  format: (value: unknown) => string = (value) => clip(String(value ?? "—")),
) {
  if (same(before, after)) return
  changes.push({ path, label, from: format(before), to: format(after) })
}

export function diffHistoryState(prev: HistorySnapshot, next: HistorySnapshot): HistoryChange[] {
  const changes: HistoryChange[] = []
  const a = prev.animationConfig
  const b = next.animationConfig

  add(changes, "text", "Text", prev.text, next.text, quote)

  add(changes, "animation.tweenType", "Tween", a.tweenType, b.tweenType)
  add(changes, "animation.duration", "Duration", a.duration, b.duration, (v) => num(v, "s"))
  add(changes, "animation.delay", "Delay", a.delay, b.delay, (v) => num(v, "s"))
  add(changes, "animation.ease", "Ease", a.ease, b.ease)
  if (b.ease === "custom" || a.ease === "custom") {
    add(changes, "animation.customEase", "Curve", curveText(a), curveText(b))
  }
  add(changes, "animation.x", "X", a.x, b.x, offsetText)
  add(changes, "animation.y", "Y", a.y, b.y, offsetText)
  add(changes, "animation.scale", "Scale", a.scale, b.scale, (v) => num(v))
  add(changes, "animation.rotation", "Rotate", a.rotation, b.rotation, (v) => num(v, "°"))
  add(changes, "animation.rotationX", "Rotate X", a.rotationX, b.rotationX, (v) => num(v, "°"))
  add(changes, "animation.rotationY", "Rotate Y", a.rotationY, b.rotationY, (v) => num(v, "°"))
  add(changes, "animation.skewX", "Skew X", a.skewX, b.skewX, (v) => num(v, "°"))
  add(changes, "animation.skewY", "Skew Y", a.skewY, b.skewY, (v) => num(v, "°"))
  add(changes, "animation.opacity", "Opacity", a.opacity, b.opacity, (v) => num(v))
  add(changes, "animation.perspective", "Depth", a.perspective, b.perspective, (v) => (v ? num(v, "px") : "flat"))
  add(changes, "animation.transformOrigin", "Pivot", a.transformOrigin, b.transformOrigin)
  add(changes, "animation.repeat", "Repeat", a.repeat, b.repeat, (v) => (v === -1 ? "∞" : num(v)))
  add(changes, "animation.yoyo", "Yoyo", a.yoyo, b.yoyo, onOff)
  add(changes, "animation.filter", "Filter", a.filter, b.filter, (v) => filterText(v as AnimationConfig["filter"]))

  const fromFields: { key: keyof NonNullable<AnimationConfig["fromValues"]>; label: string; format: (value: unknown) => string }[] = [
    { key: "x", label: "From X", format: offsetText },
    { key: "y", label: "From Y", format: offsetText },
    { key: "scale", label: "From scale", format: (v) => num(v) },
    { key: "rotation", label: "From rotate", format: (v) => num(v, "°") },
    { key: "rotationX", label: "From rotate X", format: (v) => num(v, "°") },
    { key: "rotationY", label: "From rotate Y", format: (v) => num(v, "°") },
    { key: "skewX", label: "From skew X", format: (v) => num(v, "°") },
    { key: "skewY", label: "From skew Y", format: (v) => num(v, "°") },
    { key: "opacity", label: "From opacity", format: (v) => num(v) },
  ]
  for (const field of fromFields) {
    add(changes, `animation.from.${field.key}`, field.label, a.fromValues?.[field.key], b.fromValues?.[field.key], field.format)
  }
  add(changes, "animation.from.filter", "From filter", a.fromValues?.filter, b.fromValues?.filter, (v) => filterText(v as AnimationConfig["filter"]))

  for (const key of Object.keys(STYLE_LABELS) as (keyof AnimationConfig["customStyles"])[]) {
    add(changes, `style.${key}`, STYLE_LABELS[key], a.customStyles?.[key], b.customStyles?.[key], key === "overflowHidden" || key === "containerOverflow" ? onOff : undefined)
  }

  const bgA = prev.backgroundConfig
  const bgB = next.backgroundConfig
  add(changes, "background.type", "Background", bgA.type, bgB.type)
  add(changes, "background.color", "Background color", bgA.color, bgB.color)
  add(changes, "background.gradient", "Gradient", summarizeGradient(bgA), summarizeGradient(bgB))
  add(changes, "background.image", "Image", bgA.image ? "set" : "none", bgB.image ? "set" : "none")

  const sA = prev.splitTextConfig
  const sB = next.splitTextConfig
  add(changes, "split.enabled", "Split", sA.enabled, sB.enabled, onOff)
  add(changes, "split.type", "Split by", sA.type, sB.type)
  add(changes, "split.stagger", "Stagger", sA.stagger, sB.stagger, (v) => num(v, "s"))
  add(changes, "split.mask", "Mask", sA.mask, sB.mask, onOff)
  add(changes, "split.spread", "Spread", sA.spread, sB.spread, (v) => num(v, "em"))
  add(changes, "split.from", "Stagger from", sA.staggerFrom, sB.staggerFrom)

  return changes
}

function summarizeGradient(config: BackgroundConfig) {
  if (config.type !== "gradient") return "off"
  return `${config.gradient?.type ?? "linear"} ${config.gradient?.direction ?? ""}`.trim()
}

export function describeHistoryChanges(changes: HistoryChange[]) {
  const coalesceKey = changes.map((change) => change.path).sort().join("|")
  if (changes.length === 1) {
    const change = changes[0]
    return { label: change.label, detail: `${change.from} → ${change.to}`, coalesceKey }
  }
  if (changes.length <= 3) {
    return {
      label: changes.map((change) => change.label).join(", "),
      detail: changes.map((change) => `${change.from} → ${change.to}`).join(" · "),
      coalesceKey,
    }
  }
  return {
    label: `${changes.length} values`,
    detail: changes.slice(0, 3).map((change) => change.label).join(", "),
    coalesceKey,
  }
}
