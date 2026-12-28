import type { AnimationConfig, BackgroundConfig, CustomEaseSpec, SplitTextConfig } from "@/types/animation"
import type { TimelineAlign, TimelineProject } from "@/types/timeline"
import {
  defaultAnimationConfig,
  defaultBackgroundConfig,
  defaultPreviewText,
  defaultSplitTextConfig,
  resolvePreset,
} from "@/lib/defaults"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { TIMELINE_PRESETS, buildPresetProject } from "@/lib/timeline-presets"

// One portable format for everything that leaves the editor: autosave, share
// links, effect pages and video. No store imports, so servers can use it too.

export interface TextDocument {
  text: string
  animationConfig: AnimationConfig
  backgroundConfig: BackgroundConfig
  splitTextConfig: SplitTextConfig
  activePresetId: string | null
}

export type SharedDocument =
  | { mode: "text"; text: TextDocument }
  | { mode: "timeline"; timeline: TimelineProject }

export function documentFromPreset(presetId: string, text: string = defaultPreviewText): TextDocument | null {
  const preset = ANIMATION_PRESETS.find((p) => p.id === presetId)
  if (!preset) return null
  return {
    text,
    ...resolvePreset(preset),
    backgroundConfig: structuredClone(defaultBackgroundConfig),
    activePresetId: preset.id,
  }
}

// ── Sanitizing ────────────────────────────────────────────────────────────────
// Links are written by strangers. Every value is rebuilt from the defaults, so
// only known fields of the right type and a sane size ever reach the stores.

/** How much a link may carry, so a hostile one can't freeze the page. */
const LINK_LIMITS = { text: 400, tracks: 40, labels: 50 }
/** For work saved in this browser: it's the visitor's own, so none of it may be cut. */
export const NO_LIMITS: typeof LINK_LIMITS = { text: Infinity, tracks: Infinity, labels: Infinity }

const EASE = /^(none|custom|(power[1-4]|back|elastic|bounce|circ|expo|sine)\.(in|out|inOut))$/

type Raw = Record<string, unknown>
const asRaw = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {})
const num = (v: unknown, fallback: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const str = (v: unknown, fallback: string, max = 120) => (typeof v === "string" ? v.slice(0, max) : fallback)
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback

/** Style values end up in CSS. Nothing that could load a URL or close a rule gets through. */
const css = (v: unknown, fallback: string) =>
  typeof v === "string" && v.length <= 160 && !/url\(|image-set|[;{}<>\\]/i.test(v) ? v : fallback

const offset = (v: unknown, fallback: number | string) =>
  typeof v === "string" ? (/^-?\d+(\.\d+)?%$/.test(v) ? v : fallback) : num(v, fallback as number, -5000, 5000)

function filter(v: unknown, fallback: AnimationConfig["filter"]): AnimationConfig["filter"] {
  const raw = asRaw(v)
  return {
    type: oneOf(raw.type, ["blur", "brightness", "contrast", "saturate"], fallback.type),
    value: num(raw.value, fallback.value, 0, 400),
  }
}

function pose(raw: Raw, d: AnimationConfig | NonNullable<AnimationConfig["fromValues"]>) {
  return {
    x: offset(raw.x, d.x ?? 0),
    y: offset(raw.y, d.y ?? 0),
    scale: num(raw.scale, d.scale ?? 1, 0, 20),
    rotation: num(raw.rotation, d.rotation ?? 0, -3600, 3600),
    rotationX: num(raw.rotationX, d.rotationX ?? 0, -3600, 3600),
    rotationY: num(raw.rotationY, d.rotationY ?? 0, -3600, 3600),
    skewX: num(raw.skewX, d.skewX ?? 0, -90, 90),
    skewY: num(raw.skewY, d.skewY ?? 0, -90, 90),
    opacity: num(raw.opacity, d.opacity ?? 1, 0, 1),
    filter: filter(raw.filter, d.filter ?? defaultAnimationConfig.filter),
  }
}

function curve(v: unknown): CustomEaseSpec {
  const raw = asRaw(v)
  if (raw.type === "spring") {
    const spring: CustomEaseSpec = { type: "spring" }
    const limits = { visualDuration: [0.05, 10], bounce: [0, 1], stiffness: [1, 2000], damping: [0, 200], mass: [0.05, 50] } as const
    for (const [key, [min, max]] of Object.entries(limits)) {
      if (typeof raw[key] === "number") spring[key as keyof typeof limits] = num(raw[key], min, min, max)
    }
    return spring
  }
  const points = Array.isArray(raw.ease) && raw.ease.length === 4 ? raw.ease : [0.25, 0.1, 0.25, 1]
  return { type: "easing", ease: points.map((n, i) => num(n, 0, i % 2 ? -5 : 0, i % 2 ? 5 : 1)) as [number, number, number, number] }
}

export function sanitizeAnimation(v: unknown): AnimationConfig {
  const raw = asRaw(v)
  const d = defaultAnimationConfig
  const styles = asRaw(raw.customStyles)
  const text = (key: keyof AnimationConfig["customStyles"]) => css(styles[key], d.customStyles[key] as string)
  return {
    ...pose(raw, d),
    perspective: num(raw.perspective, 0, 0, 5000),
    transformOrigin: typeof raw.transformOrigin === "string" && /^\d{1,3}% \d{1,3}%$/.test(raw.transformOrigin) ? raw.transformOrigin : d.transformOrigin,
    duration: num(raw.duration, d.duration, 0.01, 60),
    delay: num(raw.delay, 0, 0, 60),
    ease: typeof raw.ease === "string" && EASE.test(raw.ease) ? raw.ease : d.ease,
    customEase: curve(raw.customEase),
    tweenType: oneOf(raw.tweenType, ["from", "to", "fromTo"], d.tweenType),
    stagger: num(raw.stagger, 0, 0, 10),
    repeat: Math.round(num(raw.repeat, 0, -1, 100)),
    yoyo: raw.yoyo === true,
    fromValues: pose(asRaw(raw.fromValues), d.fromValues!),
    customStyles: {
      fontSize: text("fontSize"),
      fontFamily: text("fontFamily"),
      fontWeight: text("fontWeight"),
      letterSpacing: text("letterSpacing"),
      background: text("background"),
      color: text("color"),
      textDecoration: text("textDecoration"),
      textTransform: text("textTransform"),
      lineHeight: text("lineHeight"),
      overflowHidden: styles.overflowHidden === true,
      containerOverflow: styles.containerOverflow === true,
    },
  }
}

export function sanitizeSplit(v: unknown): SplitTextConfig {
  const raw = asRaw(v)
  return {
    enabled: raw.enabled === true,
    type: oneOf(raw.type, ["chars", "words", "lines"], defaultSplitTextConfig.type),
    stagger: num(raw.stagger, defaultSplitTextConfig.stagger, 0, 10),
    staggerFrom: oneOf(raw.staggerFrom, ["start", "center", "end", "random", "edges"], "start"),
    mask: raw.mask === true,
    spread: num(raw.spread, 0, -10, 10),
  }
}

export function sanitizeText(v: unknown, limits = LINK_LIMITS): TextDocument {
  const raw = asRaw(v)
  const bg = asRaw(raw.backgroundConfig)
  const gradient = asRaw(bg.gradient)
  const d = defaultBackgroundConfig
  const colors = Array.isArray(gradient.colors) ? gradient.colors.slice(0, 5).map((c) => css(c, "#000000")) : []
  // Only pictures carried in the document itself: a remote one could track whoever opens the link
  const image = typeof bg.image === "string" && /^data:image\/(png|jpe?g|webp|gif|avif);base64,[\w+/=]+$/.test(bg.image) ? bg.image : null
  const type = oneOf(bg.type, ["solid", "gradient", "image"], d.type)
  return {
    text: str(raw.text, defaultPreviewText, limits.text),
    animationConfig: sanitizeAnimation(raw.animationConfig),
    splitTextConfig: sanitizeSplit(raw.splitTextConfig),
    backgroundConfig: {
      type: type === "image" && !image ? "solid" : type,
      color: css(bg.color, d.color),
      gradient: {
        type: oneOf(gradient.type, ["linear", "radial"], d.gradient.type),
        colors: colors.length >= 2 ? colors : [...d.gradient.colors],
        direction: css(gradient.direction, d.gradient.direction),
      },
      image,
    },
    activePresetId: ANIMATION_PRESETS.some((p) => p.id === raw.activePresetId) ? (raw.activePresetId as string) : null,
  }
}

/** Animations and splits are rebuilt here; the timeline store validates the rest on load. */
export function sanitizeTimeline(v: unknown, limits = LINK_LIMITS): TimelineProject | null {
  const raw = asRaw(v)
  if (!Array.isArray(raw.items)) return null
  const items = raw.items.slice(0, limits.tracks).map(asRaw).map((item, order) => ({
    id: str(item.id, `track-${order}`, 80).replace(/[^\w-]/g, ""),
    label: str(item.label, `Track ${order + 1}`),
    text: str(item.text, "", limits.text),
    animation: sanitizeAnimation(item.animation),
    splitTextConfig: sanitizeSplit(item.splitTextConfig),
    duration: num(item.duration, 1, 0.01, 60),
    position: position(item.position),
    order: num(item.order, order, 0, limits.tracks),
    ...(typeof item.ease === "string" && EASE.test(item.ease) ? { ease: item.ease } : {}),
    ...(item.align === "left" || item.align === "right" ? { align: item.align as TimelineAlign } : {}),
    ...(item.pos ? { pos: { xp: num(asRaw(item.pos).xp, 0, -48, 48), yp: num(asRaw(item.pos).yp, 0, -48, 48) } } : {}),
  }))
  const labels = (Array.isArray(raw.labels) ? raw.labels : []).slice(0, limits.labels).map(asRaw).map((label, i) => ({
    id: `label-${i}`,
    name: str(label.name, `Label ${i + 1}`, 60),
    time: num(label.time, 0, 0, 600),
  }))
  return {
    // Says which preset it came from, so the panel can mark it after a refresh
    id: typeof raw.id === "string" && /^(tl-project|mine)-[\w-]{1,60}$/.test(raw.id) ? raw.id : "timeline",
    name: str(raw.name, "Untitled Timeline"),
    items,
    labels,
    repeat: Math.round(num(raw.repeat, 0, -1, 100)),
    repeatDelay: num(raw.repeatDelay, 0, 0, 60),
    yoyo: raw.yoyo === true,
    totalDuration: 0,
  }
}

function position(v: unknown): TimelineProject["items"][number]["position"] {
  const raw = asRaw(v)
  const shift = num(raw.offset, 0, -60, 60)
  switch (raw.type) {
    case "start":
      return { type: "start" }
    case "withPrevious":
      return { type: "withPrevious", offset: shift }
    case "atTime":
      return { type: "atTime", time: num(raw.time, 0, 0, 600) }
    case "label":
      return { type: "label", label: str(raw.label, "", 60), offset: shift }
    default:
      return { type: "afterPrevious", offset: shift }
  }
}

// ── Links ─────────────────────────────────────────────────────────────────────
// The whole document travels in the part after "#", which browsers never send
// to a server: nothing is uploaded, and links can't expire.
//   #s=…  a packed document     #p=bounce-in  a text preset     #t=pull-quote  a sequence

/** Drops everything that matches the defaults; sanitizing puts it back. */
function trim(value: unknown, base: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value
  const out: Raw = {}
  for (const [key, v] of Object.entries(value)) {
    const b = asRaw(base)[key]
    if (v === undefined || JSON.stringify(v) === JSON.stringify(b)) continue
    out[key] = trim(v, b)
  }
  return out
}

function trimTrack(item: TimelineProject["items"][number]) {
  return {
    ...item,
    animation: trim(item.animation, defaultAnimationConfig),
    splitTextConfig: trim(item.splitTextConfig, defaultSplitTextConfig),
  }
}

async function pipe(bytes: Uint8Array<ArrayBuffer>, stream: GenericTransformStream): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())
}

export async function encodeLink(doc: SharedDocument): Promise<string> {
  const slim = doc.mode === "text"
    ? {
        m: "text",
        d: {
          text: doc.text.text,
          animationConfig: trim(doc.text.animationConfig, defaultAnimationConfig),
          splitTextConfig: trim(doc.text.splitTextConfig, defaultSplitTextConfig),
          // A picture would make the link megabytes long
          backgroundConfig: trim(
            { ...doc.text.backgroundConfig, image: null, ...(doc.text.backgroundConfig.type === "image" ? { type: "solid" } : {}) },
            defaultBackgroundConfig,
          ),
          activePresetId: doc.text.activePresetId,
        },
      }
    : { m: "timeline", d: { ...doc.timeline, items: doc.timeline.items.map(trimTrack) } }
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw"))
  let binary = ""
  for (const byte of packed) binary += String.fromCharCode(byte)
  return `#s=${btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`
}

/** Null when the hash isn't one of ours. Throws when it is but can't be read. */
export async function decodeLink(hash: string): Promise<SharedDocument | null> {
  const [, kind, value] = /^#([spt])=(.+)$/.exec(hash) ?? []
  if (!kind) return null
  if (kind === "p") {
    const text = documentFromPreset(value)
    if (!text) throw new Error("Unknown preset")
    return { mode: "text", text }
  }
  if (kind === "t") {
    const preset = TIMELINE_PRESETS.find((p) => p.id === value)
    if (!preset) throw new Error("Unknown sequence")
    return { mode: "timeline", timeline: buildPresetProject(preset) }
  }
  if (value.length > 60_000) throw new Error("Link too long")
  const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"))
  const bytes = await pipe(Uint8Array.from(binary, (c) => c.charCodeAt(0)), new DecompressionStream("deflate-raw"))
  if (bytes.length > 2_000_000) throw new Error("Link too large")
  const raw = asRaw(JSON.parse(new TextDecoder().decode(bytes)))
  if (raw.m === "timeline") {
    const timeline = sanitizeTimeline(raw.d)
    if (!timeline) throw new Error("No tracks")
    return { mode: "timeline", timeline }
  }
  return { mode: "text", text: sanitizeText(raw.d) }
}
