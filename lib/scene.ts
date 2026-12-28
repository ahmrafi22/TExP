import { gsap } from "gsap"
import type { CSSProperties } from "react"
import type { SharedDocument } from "@/lib/document"
import { computeBackgroundStyles, computeTextStyles, resetAndPrepareElement, resolveTargets, runTextTween } from "@/lib/animation-engine"
import { buildGsapTimeline, itemFullDuration, STAGE_CONTAINER, placementStyles, resolveItemPos, computeLayout, trackTextStyles } from "@/utils/timeline-builder"

// Plays a document in any element, without React or the stores: effect pages
// use it for their live demos and the video renderer uses it off screen.

/** How many passes stand in for "forever" where something has to end. */
const LOOP_PASSES = 3

export interface Scene {
  /** Paused at the start. */
  timeline: gsap.core.Timeline
  duration: number
  /** Everything the timeline moves. */
  targets: Element[]
  background: CSSProperties | null
  destroy: () => void
}

interface SceneOptions {
  /** Called once the text is laid out at rest, before anything is animated. */
  onLayout?: (targets: Element[]) => void
}

const finite = (repeat: number) => (repeat < 0 ? LOOP_PASSES - 1 : repeat)
const div = (parent: HTMLElement, styles: CSSProperties) => {
  const el = document.createElement("div")
  Object.assign(el.style, styles)
  parent.appendChild(el)
  return el
}

export function buildScene(host: HTMLElement, doc: SharedDocument, { onLayout }: SceneOptions = {}): Scene {
  host.replaceChildren()
  const scene = doc.mode === "text" ? textScene(host, doc.text, onLayout) : timelineScene(host, doc.timeline, onLayout)
  return {
    ...scene,
    destroy: () => {
      scene.timeline.kill()
      host.replaceChildren()
    },
  }
}

function textScene(host: HTMLElement, doc: Extract<SharedDocument, { mode: "text" }>["text"], onLayout?: SceneOptions["onLayout"]) {
  const { customStyles } = doc.animationConfig
  const config = { ...doc.animationConfig, repeat: finite(doc.animationConfig.repeat) }
  const stage = div(host, { position: "absolute", inset: "0", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" })
  const clip = div(stage, { maxWidth: "94%", overflow: customStyles.overflowHidden ? "hidden" : "visible" })
  const element = div(clip, { textAlign: "center" })
  element.textContent = doc.text
  resetAndPrepareElement(element, computeTextStyles(customStyles), doc.text, doc.splitTextConfig)

  const resolved = resolveTargets(element, doc.splitTextConfig)
  const targets = resolved ? (Array.isArray(resolved) ? resolved : [resolved]) : []
  onLayout?.(targets)
  const timeline = gsap.timeline({ paused: true })
  if (resolved) timeline.add(runTextTween(resolved, config, doc.splitTextConfig), 0)
  return {
    timeline,
    duration: Math.max(timeline.duration(), itemFullDuration({ text: doc.text, duration: config.duration, animation: config, splitTextConfig: doc.splitTextConfig }) + config.delay),
    targets,
    background: computeBackgroundStyles(doc.backgroundConfig),
  }
}

function timelineScene(host: HTMLElement, source: Extract<SharedDocument, { mode: "timeline" }>["timeline"], onLayout?: SceneOptions["onLayout"]) {
  const project = {
    ...source,
    repeat: finite(source.repeat),
    items: source.items.map((item) => ({ ...item, animation: { ...item.animation, repeat: finite(item.animation.repeat) } })),
  }
  const stage = div(host, { position: "absolute", inset: "0", overflow: "hidden", ...STAGE_CONTAINER })
  const byId: Record<string, Element | Element[]> = {}
  const items = [...project.items].sort((a, b) => a.order - b.order).filter((i) => i.duration > 0)
  items.forEach((item, index) => {
    const { customStyles } = item.animation
    const slot = div(stage, placementStyles(item, resolveItemPos(item, index, items.length)))
    const clip = div(slot, customStyles.overflowHidden || customStyles.containerOverflow
      ? { boxSizing: "border-box", width: "fit-content", maxWidth: "calc(100% + 0.12em)", padding: "0.1em 0.06em", margin: "-0.1em -0.06em", overflow: "hidden" }
      : { width: "fit-content", maxWidth: "100%" })
    const element = div(clip, { overflowWrap: "break-word" })
    element.textContent = item.text
    resetAndPrepareElement(element, trackTextStyles(customStyles), item.text, item.splitTextConfig)
    const resolved = resolveTargets(element, item.splitTextConfig)
    if (resolved) byId[item.id] = resolved
  })
  const targets = Object.values(byId).flat()
  onLayout?.(targets)
  const timeline = buildGsapTimeline(project, byId)
  const cycle = computeLayout(project).totalDuration
  return {
    timeline,
    duration: Math.max(timeline.totalDuration(), cycle),
    targets,
    background: null,
  }
}
