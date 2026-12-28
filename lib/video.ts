import type { SharedDocument } from "@/lib/document"
import type { BackgroundConfig } from "@/types/animation"
import { computeTextStyles } from "@/lib/animation-engine"
import { buildScene } from "@/lib/scene"

// Draws a document onto a canvas at any moment, and turns that into a video
// file. Every frame is computed rather than recorded, so a slow computer makes
// the export take longer, never look worse.

export interface FrameSize {
  width: number
  height: number
}

export interface VideoOptions extends FrameSize {
  /** 1 lays the frame out at a comfortable reading size; higher brings the text closer. */
  zoom: number
  transparent: boolean
}

export interface FrameRenderer {
  /** Length of the finished video, including the closing hold. */
  duration: number
  draw: (canvas: HTMLCanvasElement, time: number) => void
  destroy: () => void
}

/** The result stays readable for a beat after the last letter lands. */
const HOLD_SECONDS = 1
const MAX_SECONDS = 60
/** Shorter side of the frame, in the same CSS pixels the text was designed in. */
const LAYOUT_BASE = 540

/** One word as laid out at rest, and the element whose motion carries it. */
interface Run {
  target: Element
  text: string
  x: number
  baseline: number
  font: string
  letterSpacing: string
  color: string
  clip: DOMRect | null
}

interface Shape {
  target: Element
  rect: DOMRect
  color: string
  clip: DOMRect | null
}

/** Everything one moving element carries, drawn and transformed together. */
interface Layer {
  target: Element
  clip: DOMRect | null
  shapes: Shape[]
  runs: Run[]
}

export async function createFrameRenderer(doc: SharedDocument, options: VideoOptions): Promise<FrameRenderer> {
  const { width, height, zoom, transparent } = options
  const scale = (Math.min(width, height) / LAYOUT_BASE) * zoom

  const host = document.createElement("div")
  host.setAttribute("aria-hidden", "true")
  Object.assign(host.style, {
    position: "fixed", left: "0", top: "0", zIndex: "-1", opacity: "0", pointerEvents: "none", contain: "layout paint style",
    width: `${width / scale}px`, height: `${height / scale}px`, lineHeight: "1.5", letterSpacing: "normal",
  })
  const background = doc.mode === "text" ? doc.text.backgroundConfig : null
  const followsTheme = !background || (background.type === "solid" && background.color === "auto") || (background.type === "image" && !background.image)
  host.style.color = followsTheme ? "var(--canvas-text)" : "var(--foreground)"
  document.body.appendChild(host)

  await loadFonts(doc)
  const image = background?.type === "image" && background.image ? await loadImage(background.image) : null

  let layers: Layer[] = []
  const boxes = new Map<Element, DOMRect>()
  const scene = buildScene(host, doc, {
    onLayout: (targets) => {
      const origin = host.getBoundingClientRect()
      const toHost = (r: DOMRect) => new DOMRect(r.x - origin.x, r.y - origin.y, r.width, r.height)
      const moving = new Set(targets)
      for (const t of targets) boxes.set(t, toHost(t.getBoundingClientRect()))
      layers = readLayout(host, moving, toHost)
    },
  })
  const themeBackground = getComputedStyle(document.documentElement).getPropertyValue("--canvas-bg").trim()

  const draw = (canvas: HTMLCanvasElement, time: number) => {
    const ctx = canvas.getContext("2d")!
    // The preview canvas is smaller than the file, but shows the same frame
    const k = (canvas.width / width) * scale
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (!transparent) paintBackground(ctx, canvas, followsTheme ? null : background, themeBackground, image)

    scene.timeline.totalTime(Math.min(time, scene.duration))
    for (const { target, shapes, runs, clip } of layers) {
      const style = getComputedStyle(target)
      const opacity = Number(style.opacity)
      if (opacity <= 0) continue
      const matrix = new DOMMatrix(style.transform === "none" ? undefined : style.transform)
      const box = boxes.get(target) ?? new DOMRect()
      const [ox, oy] = style.transformOrigin.split(" ").map(parseFloat)
      const pivot = { x: box.x + ox, y: box.y + oy }
      const paint = (c: CanvasRenderingContext2D) => {
        for (const shape of shapes) {
          c.fillStyle = shape.color
          c.fillRect(shape.rect.x, shape.rect.y, shape.rect.width, shape.rect.height)
        }
        for (const run of runs) {
          c.font = run.font
          if ("letterSpacing" in c) c.letterSpacing = run.letterSpacing
          c.fillStyle = run.color
          c.fillText(run.text, run.x, run.baseline)
        }
      }

      ctx.save()
      ctx.setTransform(k, 0, 0, k, 0, 0)
      if (clip) {
        ctx.beginPath()
        ctx.rect(clip.x, clip.y, clip.width, clip.height)
        ctx.clip()
      }
      ctx.globalAlpha = opacity
      ctx.filter = canvasFilter(style.filter, k * Math.sqrt(Math.abs(matrix.a * matrix.d - matrix.b * matrix.c)))
      if (Math.abs(matrix.m14) + Math.abs(matrix.m24) > 1e-7) {
        drawInPerspective(ctx, paint, box, pivot, matrix, k)
      } else {
        ctx.translate(pivot.x, pivot.y)
        // Without perspective a 3D rotation flattens to exactly this
        ctx.transform(matrix.m11, matrix.m12, matrix.m21, matrix.m22, matrix.m41, matrix.m42)
        ctx.translate(-pivot.x, -pivot.y)
        paint(ctx)
      }
      ctx.restore()
    }
  }

  return {
    duration: Math.min(MAX_SECONDS, scene.duration + HOLD_SECONDS),
    draw,
    destroy: () => {
      scene.destroy()
      host.remove()
    },
  }
}

// ── Reading the layout ────────────────────────────────────────────────────────

/** Walks the text the browser laid out, so wrapping and spacing match the canvas exactly. */
function readLayout(host: HTMLElement, moving: Set<Element>, toHost: (r: DOMRect) => DOMRect): Layer[] {
  const runs: Run[] = []
  const shapes: Shape[] = []
  const measure = document.createElement("canvas").getContext("2d")!
  const carrier = (el: Element | null): Element => {
    for (let e = el; e && e !== host; e = e.parentElement) if (moving.has(e)) return e
    return el!
  }
  const clipOf = (el: Element | null): DOMRect | null => {
    let clip: DOMRect | null = null
    for (let e = el; e && e !== host; e = e.parentElement) {
      if (moving.has(e) || !/hidden|clip/.test(getComputedStyle(e).overflow)) continue
      const box = toHost(e.getBoundingClientRect())
      // A letter's mask can sit inside a clipped line, so keep what both allow
      clip = clip ? intersect(clip, box) : box
    }
    return clip
  }

  for (const el of host.querySelectorAll<HTMLElement>("div")) {
    const color = getComputedStyle(el).backgroundColor
    if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent") {
      shapes.push({ target: carrier(el), rect: toHost(el.getBoundingClientRect()), color, clip: clipOf(el.parentElement) })
    }
  }

  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const parent = node.parentElement!
    const style = getComputedStyle(parent)
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
    measure.font = font
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = measure.measureText("x")
    const target = carrier(parent)
    const clip = clipOf(parent)
    const decorate = style.textDecorationLine

    for (const word of node.data.matchAll(/\S+/g)) {
      const range = document.createRange()
      range.setStart(node, word.index)
      range.setEnd(node, word.index + word[0].length)
      const rect = toHost(range.getBoundingClientRect())
      if (rect.width === 0) continue
      const baseline = rect.y + (rect.height - (ascent + descent)) / 2 + ascent
      const color = style.color
      runs.push({ target, text: cased(word[0], style.textTransform), x: rect.x, baseline, font, letterSpacing: style.letterSpacing === "normal" ? "0px" : style.letterSpacing, color, clip })
    }

    if (decorate !== "none") {
      const size = parseFloat(style.fontSize)
      const range = document.createRange()
      range.selectNodeContents(node)
      for (const line of range.getClientRects()) {
        const rect = toHost(line)
        const baseline = rect.y + (rect.height - (ascent + descent)) / 2 + ascent
        const y = decorate.includes("underline") ? baseline + size * 0.1 : decorate.includes("line-through") ? baseline - size * 0.28 : baseline - ascent
        shapes.push({ target, rect: new DOMRect(rect.x, y, rect.width, Math.max(1, size * 0.06)), color: style.color, clip })
      }
    }
  }

  const layers = new Map<Element, Layer>()
  const layerOf = (target: Element, clip: DOMRect | null) => {
    let layer = layers.get(target)
    if (!layer) layers.set(target, (layer = { target, clip, shapes: [], runs: [] }))
    return layer
  }
  for (const shape of shapes) layerOf(shape.target, shape.clip).shapes.push(shape)
  for (const run of runs) layerOf(run.target, run.clip).runs.push(run)
  return [...layers.values()]
}

function intersect(a: DOMRect, b: DOMRect): DOMRect {
  const x = Math.max(a.x, b.x)
  const y = Math.max(a.y, b.y)
  return new DOMRect(x, y, Math.max(0, Math.min(a.right, b.right) - x), Math.max(0, Math.min(a.bottom, b.bottom) - y))
}

function cased(text: string, transform: string): string {
  if (transform === "uppercase") return text.toUpperCase()
  if (transform === "lowercase") return text.toLowerCase()
  if (transform === "capitalize") return text.charAt(0).toUpperCase() + text.slice(1)
  return text
}

/** Canvas filters ignore the current transform, so blur has to be scaled by hand. */
function canvasFilter(filter: string, scale: number): string {
  if (!filter || filter === "none") return "none"
  return filter.replace(/blur\(([\d.]+)px\)/g, (_, px) => `blur(${(Number(px) * scale).toFixed(2)}px)`)
}

// ── Perspective ───────────────────────────────────────────────────────────────

const flat = typeof document === "undefined" ? null : document.createElement("canvas")
const bent = typeof document === "undefined" ? null : document.createElement("canvas")

/**
 * Canvas can only shear and scale, so a piece seen in perspective is painted
 * flat, cut into small triangles, and each one put where the browser's own
 * matrix says its corners go. It is assembled opaque and composited once, so
 * the triangles' shared edges never show through a fade.
 */
function drawInPerspective(
  ctx: CanvasRenderingContext2D,
  paint: (c: CanvasRenderingContext2D) => void,
  box: DOMRect,
  pivot: { x: number; y: number },
  m: DOMMatrix,
  k: number,
) {
  if (!flat || !bent || box.width === 0 || box.height === 0) return
  // Glyphs overhang their box a little
  const pad = box.height * 0.25
  const [x0, y0, w, h] = [box.x - pad, box.y - pad, box.width + pad * 2, box.height + pad * 2]
  const density = k * 1.5
  flat.width = Math.ceil(w * density)
  flat.height = Math.ceil(h * density)
  const source = flat.getContext("2d")!
  source.setTransform(density, 0, 0, density, -x0 * density, -y0 * density)
  paint(source)

  const project = (x: number, y: number) => {
    const [dx, dy] = [x - pivot.x, y - pivot.y]
    const depth = m.m14 * dx + m.m24 * dy + m.m44
    return depth <= 0.05
      ? null // behind the viewer
      : { x: ((m.m11 * dx + m.m21 * dy + m.m41) / depth + pivot.x) * k, y: ((m.m12 * dx + m.m22 * dy + m.m42) / depth + pivot.y) * k }
  }
  const cols = Math.min(48, Math.max(4, Math.ceil((w * k) / 24)))
  const rows = Math.min(24, Math.max(4, Math.ceil((h * k) / 16)))
  const grid = Array.from({ length: rows + 1 }, (_, r) =>
    Array.from({ length: cols + 1 }, (_, c) => ({ u: (c / cols) * flat.width, v: (r / rows) * flat.height, at: project(x0 + (c / cols) * w, y0 + (r / rows) * h) })),
  )

  if (bent.width !== ctx.canvas.width || bent.height !== ctx.canvas.height) {
    bent.width = ctx.canvas.width
    bent.height = ctx.canvas.height
  }
  const out = bent.getContext("2d")!
  out.setTransform(1, 0, 0, 1, 0, 0)
  out.clearRect(0, 0, bent.width, bent.height)
  type Corner = (typeof grid)[number][number]
  const triangle = (a: Corner, b: Corner, c: Corner) => {
    if (!a.at || !b.at || !c.at) return
    const det = (b.u - a.u) * (c.v - a.v) - (c.u - a.u) * (b.v - a.v)
    const [bx, by, cx, cy] = [b.at.x - a.at.x, b.at.y - a.at.y, c.at.x - a.at.x, c.at.y - a.at.y]
    const [m11, m12] = [(bx * (c.v - a.v) - cx * (b.v - a.v)) / det, (by * (c.v - a.v) - cy * (b.v - a.v)) / det]
    const [m21, m22] = [(cx * (b.u - a.u) - bx * (c.u - a.u)) / det, (cy * (b.u - a.u) - by * (c.u - a.u)) / det]
    // Grown by half a pixel, so neighbours overlap instead of leaving a hairline
    const [mx, my] = [(a.at.x + b.at.x + c.at.x) / 3, (a.at.y + b.at.y + c.at.y) / 3]
    const grow = (p: { x: number; y: number }) => {
      const length = Math.hypot(p.x - mx, p.y - my) || 1
      return [p.x + ((p.x - mx) / length) * 0.8, p.y + ((p.y - my) / length) * 0.8] as const
    }
    out.save()
    out.beginPath()
    out.moveTo(...grow(a.at))
    out.lineTo(...grow(b.at))
    out.lineTo(...grow(c.at))
    out.closePath()
    out.clip()
    out.transform(m11, m12, m21, m22, a.at.x - m11 * a.u - m21 * a.v, a.at.y - m12 * a.u - m22 * a.v)
    out.drawImage(flat, 0, 0)
    out.restore()
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const [tl, tr, bl, br] = [grid[r][c], grid[r][c + 1], grid[r + 1][c], grid[r + 1][c + 1]]
      triangle(tl, tr, bl)
      triangle(tr, br, bl)
    }
  }
  // The clip set by the caller stays in force
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.drawImage(bent, 0, 0)
}

// ── Assets ────────────────────────────────────────────────────────────────────

/** Fonts load on first use, and a canvas won't wait for them. */
async function loadFonts(doc: SharedDocument) {
  const probe = document.createElement("div")
  Object.assign(probe.style, { position: "fixed", visibility: "hidden", whiteSpace: "nowrap" })
  document.body.appendChild(probe)
  const parts = doc.mode === "text"
    ? [{ text: doc.text.text, styles: doc.text.animationConfig.customStyles }]
    : doc.timeline.items.map((i) => ({ text: i.text, styles: i.animation.customStyles }))
  await Promise.allSettled(parts.map(({ text, styles }) => {
    probe.removeAttribute("style")
    Object.assign(probe.style, computeTextStyles(styles))
    const s = getComputedStyle(probe)
    return document.fonts.load(`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`, text || "a")
  }))
  probe.remove()
  await document.fonts.ready
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

// ── Background ────────────────────────────────────────────────────────────────

function paintBackground(ctx: CanvasRenderingContext2D, { width: w, height: h }: FrameSize, config: BackgroundConfig | null, theme: string, image: HTMLImageElement | null) {
  if (config?.type === "image" && image) {
    const s = Math.max(w / image.naturalWidth, h / image.naturalHeight)
    ctx.drawImage(image, (w - image.naturalWidth * s) / 2, (h - image.naturalHeight * s) / 2, image.naturalWidth * s, image.naturalHeight * s)
    return
  }
  ctx.fillStyle = config?.type === "solid" ? config.color : theme
  if (config?.type === "gradient") {
    const { type, direction, colors } = config.gradient
    ctx.save()
    const gradient = type === "linear" ? linearGradient(ctx, direction, w, h) : radialGradient(ctx, direction, w, h)
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c))
    ctx.fillStyle = gradient
    // The ellipse squashes the canvas, so cover it generously
    ctx.fillRect(-4 * w, -4 * h, 8 * w, 8 * h)
    ctx.restore()
    return
  }
  ctx.fillRect(0, 0, w, h)
}

/** CSS linear-gradient geometry: keywords, corners and degrees. */
function linearGradient(ctx: CanvasRenderingContext2D, direction: string, w: number, h: number) {
  let dx = 0
  let dy = 1
  const degrees = /^(-?[\d.]+)deg$/.exec(direction)
  if (degrees) {
    const a = (Number(degrees[1]) * Math.PI) / 180
    dx = Math.sin(a)
    dy = -Math.cos(a)
  } else {
    const x = direction.includes("right") ? 1 : direction.includes("left") ? -1 : 0
    const y = direction.includes("bottom") ? 1 : direction.includes("top") ? -1 : 0
    // Towards a corner, the halfway line runs through the other two corners
    const length = x && y ? Math.hypot(w, h) : 1
    dx = x && y ? (x * h) / length : x
    dy = x && y ? (y * w) / length : y
  }
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2
  return ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half)
}

/** CSS radial-gradient geometry, sized to the farthest corner. */
function radialGradient(ctx: CanvasRenderingContext2D, direction: string, w: number, h: number) {
  const cx = /at .*left/.test(direction) ? 0 : /at .*right/.test(direction) ? w : w / 2
  const cy = /at .*top/.test(direction) ? 0 : /at .*bottom/.test(direction) ? h : h / 2
  const rx = Math.max(cx, w - cx)
  const ry = Math.max(cy, h - cy)
  if (direction.startsWith("ellipse")) {
    ctx.translate(cx, cy)
    ctx.scale(1, ry / rx)
    return ctx.createRadialGradient(0, 0, 0, 0, 0, rx * Math.SQRT2)
  }
  return ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(rx, ry))
}

// ── Encoding ──────────────────────────────────────────────────────────────────

export const canMakeVideo = () => typeof VideoEncoder !== "undefined"

export interface RenderVideoOptions extends VideoOptions {
  fps: number
  onProgress: (fraction: number) => void
  signal: AbortSignal
}

export async function renderVideo(doc: SharedDocument, options: RenderVideoOptions): Promise<{ blob: Blob; extension: string }> {
  const { width, height, fps, transparent, onProgress, signal } = options
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, QUALITY_VERY_HIGH, WebMOutputFormat, getFirstEncodableVideoCodec } = await import("mediabunny")

  // MP4 plays everywhere; only WebM can carry transparency
  const mp4 = transparent ? null : await getFirstEncodableVideoCodec(["avc"], { width, height })
  const codec = mp4 ?? (await getFirstEncodableVideoCodec(["vp9", "vp8"], { width, height }))
  if (!codec) throw new Error("This browser has no video encoder for that size.")

  const renderer = await createFrameRenderer(doc, options)
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const target = new BufferTarget()
  const output = new Output({ format: mp4 ? new Mp4OutputFormat({ fastStart: "in-memory" }) : new WebMOutputFormat(), target })
  try {
    const source = new CanvasSource(canvas, { codec, quality: QUALITY_VERY_HIGH, alpha: transparent ? "keep" : "discard" })
    output.addVideoTrack(source, { frameRate: fps })
    await output.start()
    const frames = Math.ceil(renderer.duration * fps)
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted()
      renderer.draw(canvas, i / fps)
      await source.add(i / fps, 1 / fps)
      if (i % 6 === 0) {
        onProgress(i / frames)
        // Let the page breathe, so Cancel stays clickable
        await new Promise((r) => setTimeout(r))
      }
    }
    await output.finalize()
    onProgress(1)
    return { blob: new Blob([target.buffer!], { type: mp4 ? "video/mp4" : "video/webm" }), extension: mp4 ? "mp4" : "webm" }
  } catch (error) {
    if (output.state !== "finalized") await output.cancel().catch(() => {})
    throw error
  } finally {
    renderer.destroy()
  }
}
