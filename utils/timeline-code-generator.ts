// Exports a TimelineProject as runnable GSAP code + JSON (vanilla/react/vue × js/ts).
// Tweens, styles and timing all come from the same engine as the live preview,
// so the exported sequence matches what the creator shows.

import type { PlaybackOptions } from "@/types/animation"
import type { TimelineItem, TimelineProject } from "@/types/timeline"
import {
  computeLayout,
  placementStyles,
  resolveItemPos,
  STAGE_CONTAINER,
  trackTextStyles,
  serializePositionLiteral,
} from "@/utils/timeline-builder"
import {
  blockComment,
  cssRule,
  escapeHtml,
  exportTextStyles,
  fontLines,
  gsapImportLines,
  hookLines,
  indentLines,
  jsxStyle,
  jsxText,
  PLAY_ON_LOAD,
  respectReducedMotion,
  setupLines,
  splitTextCall,
  tweenCallLines,
  vueStyle,
  vueText,
  type StyleMap,
} from "@/utils/export-helpers"

export interface TimelineCodeParams {
  project: TimelineProject
  framework: "vanilla" | "react" | "vue"
  language: "js" | "ts"
  /** Sequences play on load or on scroll; hover only makes sense for a single text. */
  playback?: PlaybackOptions
}

export function generateTimelineCode(params: TimelineCodeParams) {
  return {
    animation: generateTimelineAnimation(params),
    complete: generateTimelineComplete(params),
    json: generateTimelineJson(params.project),
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Items in track order, minus the zero-duration ones the preview skips. */
function exportItems(project: TimelineProject): TimelineItem[] {
  return [...project.items].sort((a, b) => a.order - b.order).filter((i) => i.duration > 0)
}

function importLines(params: TimelineCodeParams): string[] {
  const items = exportItems(params.project)
  return gsapImportLines(params.framework, {
    split: items.some((i) => i.splitTextConfig.enabled),
    customEase: items.some((i) => (i.ease ?? i.animation.ease) === "custom"),
    scroll: params.playback?.trigger === "scroll" && items.length > 0,
  })
}

// ── Timeline construction ─────────────────────────────────────────────────────

const ELEMENTS: Record<TimelineCodeParams["framework"], string> = {
  vanilla: "elements",
  react: "elRefs.current",
  vue: "elRefs.value",
}

function timelineBody({ project, framework, playback = PLAY_ON_LOAD }: TimelineCodeParams): string[] {
  const startMap = new Map(computeLayout(project).entries.map((e) => [e.item.id, e.start]))
  const items = exportItems(project)
  const labels = new Set(project.labels.map((l) => l.name))
  const lines: string[] = []

  items.forEach((item, i) => {
    const element = `${ELEMENTS[framework]}[${i}]`
    const split = item.splitTextConfig
    if (split.enabled) lines.push(`const split${i + 1} = ${splitTextCall(element, split)};`)
    lines.push(...setupLines(split.enabled ? `split${i + 1}.${split.type}` : element, item.animation))
  })
  if (lines.length > 0) lines.push("")

  const settings: string[] = []
  if (project.repeat !== 0) {
    settings.push(`repeat: ${project.repeat}`)
    if (project.repeatDelay) settings.push(`repeatDelay: ${project.repeatDelay}`)
    if (project.yoyo) settings.push(`yoyo: true`)
  }
  if (playback.trigger === "scroll" && items.length > 0) {
    settings.push(`scrollTrigger: { trigger: ${ELEMENTS[framework]}[0], start: "top 85%" }`)
  }
  lines.push(`const tl = gsap.timeline(${settings.length > 0 ? `{ ${settings.join(", ")} }` : ""});`)
  for (const l of project.labels) lines.push(`tl.addLabel(${JSON.stringify(l.name)}, ${l.time});`)

  // GSAP's relative positions only agree with the ruler while every earlier
  // clip has an exactly known length — split clips are estimates.
  let exactSoFar = true
  items.forEach((item, i) => {
    const position = serializePositionLiteral(item.position, startMap.get(item.id) ?? 0, {
      isFirst: i === 0,
      relativeIsExact: exactSoFar,
      labels,
    })
    const split = item.splitTextConfig
    lines.push(
      "",
      `// ${item.label.replace(/\s+/g, " ")}`,
      ...tweenCallLines({
        caller: "tl",
        target: split.enabled ? `split${i + 1}.${split.type}` : `${ELEMENTS[framework]}[${i}]`,
        config: { ...item.animation, duration: item.duration, ease: item.ease ?? item.animation.ease },
        split,
        position,
      }),
    )
    if (split.enabled || item.animation.repeat < 0) exactSoFar = false
  })

  return respectReducedMotion(lines, playback)
}

// ── Animation-only snippet ────────────────────────────────────────────────────

function vanillaAnimation(params: TimelineCodeParams): string {
  return [
    ...importLines(params),
    "",
    `// One element per track, in track order`,
    `const elements = Array.from(document.querySelectorAll("[data-timeline-item]"));`,
    "",
    ...timelineBody(params),
  ].join("\n") + "\n"
}

/** Ref declarations shared by the snippet and the full component. */
function refLines({ framework, language }: TimelineCodeParams): string[] {
  const isTS = language === "ts"
  if (framework === "react") {
    return [`const elRefs = useRef${isTS ? "<Array<HTMLDivElement | null>>" : ""}([]);`]
  }
  return [
    `const elRefs = ref${isTS ? "<Array<HTMLElement | null>>" : ""}([]);`,
    `function setElRef(index${isTS ? ": number" : ""}, el${isTS ? ": unknown" : ""}) {`,
    `  elRefs.value[index] = el${isTS ? " as HTMLElement | null" : ""};`,
    `}`,
  ]
}

function componentLines(params: TimelineCodeParams): string[] {
  if (params.framework === "vanilla") return []
  return [...refLines(params), "", ...hookLines(params.framework, params.language === "ts", timelineBody(params))]
}

function generateTimelineAnimation(params: TimelineCodeParams): string {
  if (params.framework === "vanilla") return vanillaAnimation(params)
  const frameworkImport = params.framework === "react"
    ? `import { useRef } from "react";`
    : `import { onMounted, onUnmounted, ref } from "vue";`
  return [
    frameworkImport,
    ...importLines(params),
    "",
    ...componentLines(params),
  ].join("\n") + "\n"
}

// ── Complete component ────────────────────────────────────────────────────────

const STAGE_STYLES: StyleMap = {
  position: "relative",
  width: "100%",
  height: "100vh",
  overflow: "hidden",
  // Lets the text sizes below shrink with a narrow screen
  ...STAGE_CONTAINER,
}

// Same clip box as the preview: it stays still while the text moves inside it,
// padded just enough not to shave ascenders and descenders.
const CLIP_STYLES: StyleMap = {
  boxSizing: "border-box",
  width: "fit-content",
  // Room for the side padding, or the last letter wraps
  maxWidth: "calc(100% + 0.12em)",
  padding: "0.1em 0.06em",
  margin: "-0.1em -0.06em",
  overflow: "hidden",
}

const slotStyles = (item: TimelineItem, index: number, total: number): StyleMap => ({
  ...placementStyles(item, resolveItemPos(item, index, total)),
})

/** Text styles without the alignment, which the slot around it already sets. */
function textStyles(item: TimelineItem): StyleMap {
  const { textAlign: _, ...styles } = exportTextStyles(item.animation.customStyles, trackTextStyles(item.animation.customStyles))
  return styles
}

function isClipped(item: TimelineItem): boolean {
  const s = item.animation.customStyles
  return s.overflowHidden || s.containerOverflow
}

function generateTimelineComplete(params: TimelineCodeParams): string {
  const { framework, language } = params
  const items = exportItems(params.project)
  const fonts = fontLines(items.map((i) => i.animation.customStyles), framework === "vue" ? "html" : "js")

  if (framework === "vanilla") {
    const html = items.flatMap((item, i) => {
      const text = `<div class="timeline-item timeline-item-${i + 1}" data-timeline-item>${escapeHtml(item.text)}</div>`
      return [
        `  <div class="timeline-slot timeline-slot-${i + 1}">`,
        isClipped(item) ? `    <div class="timeline-clip">${text}</div>` : `    ${text}`,
        `  </div>`,
      ]
    })
    const css = [cssRule(".timeline", STAGE_STYLES)]
    if (items.some(isClipped)) css.push(cssRule(".timeline-clip", CLIP_STYLES))
    items.forEach((item, i) => {
      css.push(cssRule(`.timeline-slot-${i + 1}`, slotStyles(item, i, items.length)))
      css.push(cssRule(`.timeline-item-${i + 1}`, textStyles(item)))
    })
    return [
      ...fonts,
      vanillaAnimation(params),
      blockComment("HTML", [`<div class="timeline">`, ...html, `</div>`].join("\n")),
      "",
      blockComment("CSS", css.join("\n\n")),
    ].join("\n") + "\n"
  }

  if (framework === "react") {
    const markup = items.flatMap((item, i) => {
      const clipped = isClipped(item)
      const pad = clipped ? "          " : "        "
      const text = [
        `${pad}<div`,
        `${pad}  ref={(el) => { elRefs.current[${i}] = el; }}`,
        `${pad}  style={${jsxStyle(textStyles(item), `${pad}  `)}}`,
        `${pad}>`,
        `${pad}  ${jsxText(item.text)}`,
        `${pad}</div>`,
      ]
      return [
        `      <div style={${jsxStyle(slotStyles(item, i, items.length), "      ")}}>`,
        ...(clipped
          ? [`        <div style={${jsxStyle(CLIP_STYLES, "        ")}}>`, ...text, `        </div>`]
          : text),
        `      </div>`,
      ]
    })
    return [
      ...fonts,
      `import { useRef } from "react";`,
      ...importLines(params),
      "",
      `export default function Timeline() {`,
      indentLines(componentLines(params), "  "),
      "",
      `  return (`,
      `    <div style={${jsxStyle(STAGE_STYLES, "    ")}}>`,
      ...markup,
      `    </div>`,
      `  );`,
      `}`,
    ].join("\n") + "\n"
  }

  const template = items.flatMap((item, i) => {
    const text = `<div :ref="(el) => setElRef(${i}, el)" :style="${vueStyle(textStyles(item))}">${vueText(item.text)}</div>`
    return [
      `    <div :style="${vueStyle(slotStyles(item, i, items.length))}">`,
      ...(isClipped(item)
        ? [`      <div :style="${vueStyle(CLIP_STYLES)}">`, `        ${text}`, `      </div>`]
        : [`      ${text}`]),
      `    </div>`,
    ]
  })
  return [
    ...fonts,
    `<template>`,
    `  <div :style="${vueStyle(STAGE_STYLES)}">`,
    ...template,
    `  </div>`,
    `</template>`,
    "",
    `<script${language === "ts" ? ' lang="ts"' : ""}>`,
    `import { defineComponent, onMounted, onUnmounted, ref } from "vue";`,
    ...importLines(params),
    "",
    `export default defineComponent({`,
    `  name: "TimelineSequence",`,
    `  setup() {`,
    indentLines(componentLines(params), "    "),
    "",
    `    return { setElRef };`,
    `  },`,
    `});`,
    `</script>`,
  ].join("\n") + "\n"
}

// ── JSON export ───────────────────────────────────────────────────────────────

export function generateTimelineJson(project: TimelineProject): string {
  return JSON.stringify(project, null, 2)
}
