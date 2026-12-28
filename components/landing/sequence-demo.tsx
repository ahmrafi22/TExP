"use client"

import { useEffect, useMemo, useRef } from "react"
import { useInView } from "motion/react"
import { scoreFor } from "@/components/sequence-score"
import { wantsLessMotion } from "@/components/landing/use-play"
import { buildScene, type Scene } from "@/lib/scene"
import { TIMELINE_PRESETS, buildPresetProject } from "@/lib/timeline-presets"

const PRESET = TIMELINE_PRESETS.find((p) => p.id === "kinetic-cascade")!

/** A real sequence over its real score. Drag anywhere on the lanes to scrub. */
export default function SequenceDemo() {
  const host = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLSpanElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const scene = useRef<Scene | null>(null)
  const inView = useInView(host, { amount: 0.5, once: true })
  const { bars, total } = useMemo(() => scoreFor(PRESET), [])

  const show = () => {
    const p = scene.current?.timeline.progress() ?? 0
    if (head.current) head.current.style.left = `${p * 100}%`
    if (range.current) range.current.value = String(p)
  }

  useEffect(() => {
    let live = true
    void document.fonts.ready.then(() => {
      if (!live || !host.current) return
      scene.current = buildScene(host.current, { mode: "timeline", timeline: buildPresetProject(PRESET) })
      scene.current.timeline.eventCallback("onUpdate", show)
      if (inView && !wantsLessMotion()) scene.current.timeline.play(0)
      else scene.current.timeline.progress(1)
      show()
    })
    return () => {
      live = false
      scene.current?.destroy()
      scene.current = null
    }
  }, [inView])

  return (
    <div className="absolute inset-0 grid grid-rows-[1fr_auto] sm:grid-cols-[1fr_1.15fr] sm:grid-rows-1">
      <div className="relative min-h-40 overflow-hidden">
        <div ref={host} role="img" aria-label={`The ${PRESET.name} sequence`} className="absolute inset-0 text-canvas-text" />
      </div>
      <div className="flex items-center px-5 pb-4 sm:py-5 sm:pl-0">
        <div className="well relative w-full overflow-hidden rounded-lg p-2.5 focus-within:outline-2 focus-within:outline-ring">
          <div className="relative flex flex-col gap-1.5">
            {PRESET.items.map((item, i) => (
              <span key={item.label} className="relative h-9 rounded-md bg-foreground/4">
                <span
                  className="absolute inset-y-0 flex items-center overflow-hidden rounded-md px-2.5 text-xs font-semibold text-[oklch(0.18_0.02_260)] shadow-[inset_0_1px_0_oklch(1_0_0/0.35)]"
                  style={{ left: `${bars[i].left}%`, width: `${bars[i].width}%`, background: bars[i].color }}
                >
                  <span className="truncate">{item.text}</span>
                </span>
              </span>
            ))}
            <span ref={head} aria-hidden className="absolute -inset-y-2.5 left-0 w-0.5 -translate-x-1/2 bg-ring">
              <span className="absolute -left-[5px] top-0 h-3 w-3 rounded-b-full bg-ring" />
            </span>
            <input
              ref={range}
              type="range"
              aria-label={`Scrub through ${total.toFixed(1)} seconds`}
              min={0}
              max={1}
              step={0.001}
              defaultValue={0}
              onPointerDown={() => scene.current?.timeline.pause()}
              onChange={(e) => {
                scene.current?.timeline.pause().progress(Number(e.target.value))
                show()
              }}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
