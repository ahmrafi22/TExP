// Building blocks shared by both code exporters (Text mode + Timeline mode).
// Tween vars and text styles come from the preview engine, so exported code
// can't drift away from what the canvas shows.

import type { AnimationConfig, BackgroundConfig, PlaybackOptions, SplitTextConfig } from "@/types/animation"
import { buildFromVars, buildSetupVars, buildTweenVars, computeBackgroundStyles, computeTextStyles, fontWeightMap, isSpread, spreadSource } from "@/lib/animation-engine"
import { customEaseExpression } from "@/lib/custom-ease"
import { googleFonts, googleFontsUrl } from "@/lib/fonts"

export type ExportTarget = "vanilla" | "react" | "vue"
export type StyleMap = Record<string, string>

// ── Text styles ───────────────────────────────────────────────────────────────

const GENERIC_FAMILY: Record<string, string> = {
  Serif: "serif",
  Monospace: "monospace",
  Handwriting: "cursive",
}

/** What the app's theme colours look like, for pages that don't have its variables. */
const THEME_COLORS: Record<string, string> = {
  foreground: "currentColor",
  "muted-foreground": "#8b9099",
  primary: "#b4f03f",
  "primary-foreground": "#14210f",
  "chart-2": "#5fb4d6",
  "chart-4": "#d77fb0",
}

const portableColor = (value: string) =>
  value.replace(/var\(--([\w-]+)\)/g, (all, name: string) => (THEME_COLORS[name] ? `var(--${name}, ${THEME_COLORS[name]})` : all))

/**
 * The preview's text styles in a portable form: the app's `var(--font-key)`
 * references only exist inside TExP, so Google Fonts export by real name, and
 * its theme colours carry a fallback.
 */
export function exportTextStyles(customStyles: AnimationConfig["customStyles"], computed = computeTextStyles(customStyles)): StyleMap {
  const styles: StyleMap = { textAlign: "center" }
  for (const [key, value] of Object.entries(computed)) {
    if (value !== undefined && value !== null) styles[key] = portableColor(String(value))
  }
  const font = googleFonts.find((f) => f.key === customStyles.fontFamily)
  if (font) styles.fontFamily = `'${font.name}', ${GENERIC_FAMILY[font.category] ?? "sans-serif"}`
  return styles
}

/** Tells the reader which fonts to load; without them the text falls back silently. */
export function fontLines(used: AnimationConfig["customStyles"][], comment: "js" | "html"): string[] {
  const url = googleFontsUrl(used.map((s) => ({ key: s.fontFamily, weight: fontWeightMap[s.fontWeight] ?? s.fontWeight })))
  if (!url) return []
  const note = ["Add this to your page's <head> to load the font:", `<link rel="stylesheet" href="${url}">`]
  return comment === "html" ? [`<!-- ${note[0]}`, `${note[1]} -->`, ""] : [...note.map((l) => `// ${l}`), ""]
}

/** A stage carrying the artboard's background, or null when there is none to carry. */
export function exportStageStyles(config: BackgroundConfig): StyleMap | null {
  const background = computeBackgroundStyles(config)
  if (!background) return null
  const styles: StyleMap = { display: "grid", placeItems: "center", minHeight: "60vh", padding: "2rem" }
  for (const [key, value] of Object.entries(background)) styles[key] = String(value)
  // The uploaded picture only exists in the editor
  if (styles.backgroundImage) styles.backgroundImage = 'url("/your-background.jpg")'
  return styles
}

/** `{ a: "b" }` for JSX style props. */
export function jsxStyle(styles: StyleMap, indent = ""): string {
  const rows = Object.entries(styles).map(([k, v]) => `${indent}  ${k}: ${JSON.stringify(v)},`)
  return `{\n${rows.join("\n")}\n${indent}}`
}

/** Single-line object literal that is safe inside a double-quoted attribute. */
export function vueStyle(styles: StyleMap): string {
  const rows = Object.entries(styles).map(([k, v]) => {
    const literal = v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")
    return `${k}: '${escapeAttribute(literal)}'`
  })
  return `{ ${rows.join(", ")} }`
}

export function cssRule(selector: string, styles: StyleMap): string {
  const rows = Object.entries(styles).map(
    ([k, v]) => `  ${k.replace(/([A-Z])/g, "-$1").toLowerCase()}: ${v};`,
  )
  return `${selector} {\n${rows.join("\n")}\n}`
}

// ── Text content ──────────────────────────────────────────────────────────────

export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}

function escapeAttribute(text: string): string {
  return escapeHtml(text).replace(/"/g, "&quot;")
}

/** Plain words stay plain; anything JSX would misread becomes a string literal. */
export function jsxText(text: string): string {
  const needsLiteral = text === "" || /[{}<>&\n\r]|^\s|\s$|\s{2}/.test(text)
  return needsLiteral ? `{${JSON.stringify(text)}}` : text
}

/** Braces are escaped too, so `{{ }}` in the text isn't read as interpolation. */
export function vueText(text: string): string {
  return escapeHtml(text).replace(/\{/g, "&#123;").replace(/\}/g, "&#125;")
}

/** Wraps markup/CSS in a block comment so the exported file stays valid JS. */
export function blockComment(title: string, body: string): string {
  return `/* ${title}\n\n${body.replace(/\*\//g, "*&#47;")}\n*/`
}

export function indentLines(lines: string[], indent: string): string {
  return lines.map((l) => (l ? `${indent}${l}` : l)).join("\n")
}

// ── Imports ───────────────────────────────────────────────────────────────────

/** GSAP imports plus the plugin registration they need. */
export function gsapImportLines(
  framework: ExportTarget,
  { split, customEase, scroll }: { split: boolean; customEase: boolean; scroll?: boolean },
): string[] {
  const lines = [`import { gsap } from "gsap";`]
  const plugins: string[] = []
  if (framework === "react") {
    lines.push(`import { useGSAP } from "@gsap/react";`)
    plugins.push("useGSAP")
  }
  if (split) {
    lines.push(`import { SplitText } from "gsap/SplitText";`)
    plugins.push("SplitText")
  }
  if (scroll) {
    lines.push(`import { ScrollTrigger } from "gsap/ScrollTrigger";`)
    plugins.push("ScrollTrigger")
  }
  if (customEase) {
    lines.push(`import { CustomEase } from "gsap/CustomEase";`)
    plugins.push("CustomEase")
  }
  if (plugins.length > 0) lines.push("", `gsap.registerPlugin(${plugins.join(", ")});`)
  return lines
}

// ── Playback ──────────────────────────────────────────────────────────────────

export const PLAY_ON_LOAD: PlaybackOptions = { trigger: "load", reducedMotion: false }

export function installCommand(framework: ExportTarget): string {
  return framework === "react" ? "npm install gsap @gsap/react" : "npm install gsap"
}

/** GSAP undoes everything created inside when the query stops matching. */
export function respectReducedMotion(lines: string[], { reducedMotion }: PlaybackOptions): string[] {
  if (!reducedMotion) return lines
  return [
    `// Visitors who ask for less motion get the finished text, without the animation`,
    `gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {`,
    ...lines.map((l) => (l ? `  ${l}` : l)),
    `});`,
  ]
}

/** Runs the body when the component mounts and cleans up after it when it goes. */
export function hookLines(framework: "react" | "vue", isTS: boolean, body: string[]): string[] {
  const inner = body.map((l) => (l ? `  ${l}` : l))
  if (framework === "react") return [`useGSAP(() => {`, ...inner, `}, []);`]
  return [
    `let ctx${isTS ? ": gsap.Context | undefined" : ""};`,
    "",
    `onMounted(() => {`,
    `  ctx = gsap.context(() => {`,
    ...inner.map((l) => (l ? `  ${l}` : l)),
    `  });`,
    `});`,
    "",
    `onUnmounted(() => ctx?.revert());`,
  ]
}

// ── Tweens ────────────────────────────────────────────────────────────────────

const TRANSFORM_KEYS = ["x", "y", "scale", "rotation", "skewX", "skewY"]

function literal(value: unknown): string {
  return typeof value === "string" ? JSON.stringify(value) : String(value)
}

/** Marks a value as source code, to be printed as it is. */
const raw = (code: string) => ({ code })

function serializeVars(vars: Record<string, unknown>): string[] {
  return Object.entries(vars).flatMap(([key, value]) => {
    // A custom ease is a JS expression, not a string.
    if (key === "ease" && typeof value === "string" && value.startsWith("CustomEase.create")) {
      return `  ${key}: ${value},`
    }
    if (typeof value === "object" && value !== null && "code" in value) return `${key}: ${value.code},`.split("\n").map((l) => `  ${l}`)
    if (typeof value === "object" && value !== null) {
      const inner = Object.entries(value).map(([k, v]) => `${k}: ${literal(v)}`).join(", ")
      return `  ${key}: { ${inner} },`
    }
    return `  ${key}: ${literal(value)},`
  })
}

export interface TweenCall {
  /** `gsap` or the timeline variable. */
  caller: string
  /** Expression for the animated target(s). */
  target: string
  config: AnimationConfig
  split: SplitTextConfig
  /** Position literal. When set, the sequencer owns timing and delay is dropped. */
  position?: string
  /** Ready-made lines added to the tween's vars, e.g. a scrollTrigger. */
  extraVars?: string[]
}

/** `new SplitText(…)`, splitting by word as well so letters never break a word in two. */
export function splitTextCall(element: string, split: SplitTextConfig): string {
  const type = split.type === "chars" ? "words,chars" : split.type
  return `new SplitText(${element}, { type: "${type}"${split.mask ? `, mask: "${split.type}"` : ""} })`
}

/** Pivot and viewing distance, put in place before the tween. */
export function setupLines(target: string, config: AnimationConfig): string[] {
  const vars = buildSetupVars(config)
  if (!vars) return []
  const inner = Object.entries(vars).map(([k, v]) => `${k}: ${literal(v)}`).join(", ")
  return [`gsap.set(${target}, { ${inner} });`]
}

/** Emits one gsap/tl tween call from the exact vars the preview engine uses. */
export function tweenCallLines({ caller, target, config, split, position, extraVars = [] }: TweenCall): string[] {
  const vars = buildTweenVars(config, split) as Record<string, unknown>
  const isFromTo = config.tweenType === "fromTo" && !!config.fromValues
  const fromVars = isFromTo ? (buildFromVars(config, split) as Record<string, unknown>) : {}

  if (isSpread(split)) (isFromTo ? fromVars : vars).x = raw(spreadSource(split.spread))
  if (config.ease === "custom") vars.ease = customEaseExpression(config.customEase, config.duration)
  if (!vars.delay || position !== undefined) delete vars.delay
  if (!vars.repeat) {
    delete vars.repeat
    delete vars.yoyo
  } else if (!vars.yoyo) {
    delete vars.yoyo
  }
  if (!TRANSFORM_KEYS.some((k) => k in vars || k in fromVars)) delete vars.force3D

  const tail = position !== undefined ? `}, ${position});` : `});`
  if (isFromTo) {
    return [
      `${caller}.fromTo(${target}, {`,
      ...serializeVars(fromVars),
      `}, {`,
      ...serializeVars(vars),
      ...extraVars,
      tail,
    ]
  }
  const method = config.tweenType === "from" ? "from" : "to"
  return [`${caller}.${method}(${target}, {`, ...serializeVars(vars), ...extraVars, tail]
}
