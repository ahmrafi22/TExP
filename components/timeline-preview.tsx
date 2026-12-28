"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { gsap } from "gsap"
import { ListVideo, SkipBack } from "lucide-react"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import { useChromeStore } from "@/store/use-chrome-store"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/panel"
import Segmented from "@/components/segmented"
import { IconButton } from "@/components/tip"
import { PlayKey, Scrubber, TimeReadout } from "@/components/transport"
import { buildGsapTimeline, computeLayout, itemCycleDuration, placementStyles, resolveItemPos, STAGE_CONTAINER, trackTextStyles, validateProject } from "@/utils/timeline-builder"
import { resetAndPrepareElement, resolveTargets } from "@/lib/animation-engine"
import { blocksCanvasShortcut } from "@/lib/keyboard"
import { cn } from "@/lib/utils"
import type { TimelineItem } from "@/types/timeline"
import DialTimelineBridge from "@/components/dial-timeline-bridge"

// Last autoplay request already played. Module-level so it survives switching
// modes: a remount must not replay an old request, only a new one.
let handledAutoplay = 0

const SPEEDS = [
  { value: "0.5", label: "½×" },
  { value: "1", label: "1×" },
  { value: "2", label: "2×" },
] as const

function clampPct(n: number): number {
  return Math.min(48, Math.max(-48, n))
}

export default function TimelinePreview() {
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const itemElsRef = useRef<Record<string, HTMLElement>>({})
  const lastSyncRef = useRef(0)
  // Parked at the end showing the finished composition, rather than scrubbed there
  const restingRef = useRef(true)
  // Where the playhead was when an edit rebuilt the timeline
  const heldRef = useRef<{ time: number; playing: boolean } | null>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const dockSlotRef = useRef<HTMLDivElement>(null)

  const project = useTimelineProjectStore((s) => s.project)
  const revision = useTimelineProjectStore((s) => s.revision)
  const updateItem = useTimelineProjectStore((s) => s.updateItem)

  const currentTime = useTimelineUiStore((s) => s.currentTime)
  const isPlaying = useTimelineUiStore((s) => s.isPlaying)
  const setCurrentTime = useTimelineUiStore((s) => s.setCurrentTime)
  const setIsPlaying = useTimelineUiStore((s) => s.setIsPlaying)
  const setTimelinePanel = useChromeStore((s) => s.setTimelinePanel)
  const speed = useTimelineUiStore((s) => s.speed)
  const setSpeed = useTimelineUiStore((s) => s.setSpeed)
  const selectedItemId = useTimelineUiStore((s) => s.selectedItemId)
  const setSelectedItem = useTimelineUiStore((s) => s.setSelectedItem)
  const setLiveItemPos = useTimelineUiStore((s) => s.setLiveItemPos)
  const autoplayNonce = useTimelineUiStore((s) => s.autoplayNonce)

  // Live drag override — committed to the store once on pointerup so the GSAP
  // timeline isn't rebuilt on every pointermove.
  const [dragPos, setDragPos] = useState<{ id: string; xp: number; yp: number } | null>(null)

  const { errors, sortedItems, layout } = useMemo(() => {
    const errs = validateProject(project)
    const l = computeLayout(project)
    const items = [...project.items].sort((a, b) => a.order - b.order).filter((i) => i.duration > 0)
    return { errors: errs, sortedItems: items, layout: l }
  }, [project])

  const hasItems = project.items.length > 0
  // Infinite repeats (repeat:-1) make totalDuration = ∞ — fall back to the sum of
  // per-item cycle durations so play/scrub still work with a finite reference.
  const totalDisplay = Number.isFinite(layout.totalDuration)
    ? layout.totalDuration
    : layout.entries.reduce((acc, e) => acc + (Number.isFinite(e.end - e.start) ? e.end - e.start : itemCycleDuration(e.item)), 0)
  const canPlay = hasItems && totalDisplay > 0 && errors.every((e) => e.level !== "error")

  // Throttled → syncs playhead + play-state into the UI store (~30fps)
  const refreshPlayhead = useCallback(() => {
    const t = performance.now()
    if (t - lastSyncRef.current < 32) return
    lastSyncRef.current = t
    const tl = tlRef.current
    if (tl) {
      setCurrentTime(tl.time())
      setIsPlaying(tl.isActive())
    } else {
      setIsPlaying(false)
    }
  }, [setCurrentTime, setIsPlaying])

  // ── Rebuild the GSAP timeline when the project data actually changes ──────
  useEffect(() => {
    const held = heldRef.current

    if (!canPlay) {
      setCurrentTime(0)
      setIsPlaying(false)
      return
    }

    // Prepare every element to a clean base state (styles + split DOM)
    const targets: Record<string, Element | Element[]> = {}
    for (const item of sortedItems) {
      const el = itemElsRef.current[item.id]
      if (!el) continue
      resetAndPrepareElement(el, trackTextStyles(item.animation.customStyles), item.text, item.splitTextConfig)
      const target = resolveTargets(el, item.splitTextConfig)
      if (target && (!Array.isArray(target) || target.length > 0)) targets[item.id] = target
    }

    const nextTl = buildGsapTimeline(project, targets)
    tlRef.current = nextTl
    nextTl.eventCallback("onComplete", () => {
      setCurrentTime(nextTl.duration())
      setIsPlaying(false)
    })

    gsap.ticker.add(refreshPlayhead)
    // Editing shouldn't move the playhead. With nothing scrubbed it rests at the
    // end, where the finished composition is visible and can be arranged.
    const end = Math.min(nextTl.duration(), totalDisplay)
    restingRef.current = !held
    nextTl.time(held ? Math.min(held.time, end) : end, true)
    if (held?.playing) nextTl.timeScale(speed).play()
    setCurrentTime(nextTl.time())
    setIsPlaying(!!held?.playing)

    return () => {
      heldRef.current = restingRef.current || nextTl.progress() >= 1 ? null : { time: nextTl.time(), playing: nextTl.isActive() }
      gsap.ticker.remove(refreshPlayhead)
      try { nextTl.kill() } catch { /* noop */ }
      if (tlRef.current === nextTl) tlRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision, canPlay, setCurrentTime, setIsPlaying])

  // Preset-apply autoplay: the rebuild effect above runs first in this commit,
  // so tlRef already points at the fresh timeline. Plays it from 0 once per
  // request, mirroring how Text mode plays a preset the moment it's clicked.
  useEffect(() => {
    if (autoplayNonce === handledAutoplay) return
    // Next frame: StrictMode re-runs mount effects, which rebuilds the timeline.
    const raf = requestAnimationFrame(() => {
      handledAutoplay = autoplayNonce
      restingRef.current = false
      const tl = tlRef.current
      if (!tl) return
      tl.timeScale(speed)
      tl.progress(0).play()
      setIsPlaying(true)
    })
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplayNonce])

  // ── Transport (drives the actual gsap instance) ──────────────────────────
  const play = useCallback(() => {
    const tl = tlRef.current
    if (!tl) return
    setIsPlaying(true)
    if (restingRef.current || tl.progress() >= 1) tl.progress(0).pause()
    restingRef.current = false
    tl.timeScale(speed)
    tl.play()
  }, [speed, setIsPlaying])

  const pause = useCallback(() => {
    const tl = tlRef.current
    if (!tl) return
    tl.pause()
    setIsPlaying(false)
  }, [setIsPlaying])

  const restart = useCallback(() => {
    const tl = tlRef.current
    if (!tl) return
    restingRef.current = false
    setIsPlaying(true)
    tl.timeScale(speed)
    tl.progress(0).play()
  }, [speed, setIsPlaying])

  const toggle = useCallback(() => {
    if (isPlaying) pause()
    else play()
  }, [isPlaying, play, pause])

  const handleScrub = useCallback((value: number) => {
    const tl = tlRef.current
    if (!tl) return
    restingRef.current = false
    tl.pause()
    tl.timeScale(speed)
    const safe = Math.min(1, Math.max(0, value / Math.max(0.001, totalDisplay)))
    tl.progress(safe)
    setCurrentTime(tl.time())
  }, [totalDisplay, speed, setCurrentTime])

  // Keyboard space → toggle (skip when typing in inputs)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (blocksCanvasShortcut(e.target)) return
      if (e.code === "Space") {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle])

  // Apply speed changes to a running/paused timeline immediately
  useEffect(() => {
    tlRef.current?.timeScale(speed)
  }, [speed])

  // ── Artboard item selection + free dragging ───────────────────────────────
  const startItemDrag = useCallback(
    (item: TimelineItem, index: number, total: number, e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation()
      setSelectedItem(item.id)

      const container = canvasRef.current
      if (!container || e.button !== 0) return
      const rect = container.getBoundingClientRect()
      const startX = e.clientX
      const startY = e.clientY
      const base = resolveItemPos(item, index, total)
      let moved = false

      const handleMove = (ev: PointerEvent) => {
        if (!moved && Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) < 4) return
        moved = true
        const dxp = ((ev.clientX - startX) / rect.width) * 100
        const dyp = ((ev.clientY - startY) / rect.height) * 100
        const xp = clampPct(base.xp + dxp)
        const yp = clampPct(base.yp + dyp)
        setDragPos({ id: item.id, xp, yp })
        // Mirror into the UI store so the inspector's X/Y readouts update live
        setLiveItemPos({ id: item.id, xp, yp })
      }
      const handleUp = () => {
        window.removeEventListener("pointermove", handleMove)
        window.removeEventListener("pointerup", handleUp)
        setLiveItemPos(null)
        setDragPos((cur: { id: string; xp: number; yp: number } | null) => {
          if (cur && cur.id === item.id && moved) {
            updateItem(item.id, {
              pos: { xp: Math.round(cur.xp * 100) / 100, yp: Math.round(cur.yp * 100) / 100 },
            })
          }
          return null
        })
      }
      window.addEventListener("pointermove", handleMove)
      window.addEventListener("pointerup", handleUp)
    },
    [setSelectedItem, updateItem, setLiveItemPos],
  )
  const total = sortedItems.length

  return (
    <div className="flex h-full flex-col">
      {/* DialKit timeline dock — aligned over the transport card's slot */}
      <DialTimelineBridge getTl={() => tlRef.current} slotRef={dockSlotRef} />

      {/* Artboard */}
      <div
        ref={canvasRef}
        className="stage canvas-grid relative min-h-0 flex-1 overflow-hidden bg-canvas-bg"
        style={STAGE_CONTAINER}
        onPointerDown={(e) => {
          // Click empty canvas → deselect
          if (e.target === e.currentTarget) setSelectedItem(null)
        }}
      >
        {hasItems ? (
          sortedItems.map((item, index) => {
            const override = dragPos && dragPos.id === item.id ? dragPos : null
            const pos = override ?? resolveItemPos(item, index, total)
            const isSelected = selectedItemId === item.id
            // Style-tab overflow toggles — clip the text element's box so split
            // children and masked reveals stay inside it (artboard itself is
            // always clipped, which covers the container-overflow case too).
            const clipText = item.animation.customStyles.overflowHidden || item.animation.customStyles.containerOverflow
            return (
              /* Positioning wrapper — owns layout placement so GSAP can own the
                 animation transforms on the inner element without conflicts.
                 max-content keeps short lines centered while the 90% cap lets
                 longer text wrap before it reaches the artboard edge. */
              <div
                key={item.id}
                data-track-slot={item.id}
                style={placementStyles(item, pos)}
              >
                <div
                  onPointerDown={(e) => startItemDrag(item, index, total, e)}
                  className={cn(
                    "relative cursor-grab active:cursor-grabbing select-none",
                    isSelected &&
                      "after:pointer-events-none after:absolute after:-inset-2 after:rounded-md after:border-2 after:border-ring"
                  )}
                  title={item.label}
                >
                  {/* Static clip layer — stays put while GSAP animates the
                      element inside it, producing true masked reveals.
                      The 0.1em padding/negative-margin pair widens the clip box
                      just enough that ascenders and descenders are not shaved
                      at rest, without changing the element's layout size. */}
                  <div
                    className={cn("w-fit max-w-full", clipText && "overflow-hidden")}
                    style={clipText ? { padding: "0.1em 0.06em", margin: "-0.1em -0.06em", maxWidth: "calc(100% + 0.12em)" } : undefined}
                  >
                    <div
                      data-timeline-item-id={item.id}
                      ref={(el) => {
                        if (el) itemElsRef.current[item.id] = el
                        else delete itemElsRef.current[item.id]
                      }}
                      className="timeline-item max-w-full whitespace-normal wrap-break-word"
                      style={trackTextStyles(item.animation.customStyles)}
                    >
                      {!item.splitTextConfig.enabled && item.text}
                    </div>
                  </div>
                </div>
              </div>
            )
          })
        ) : (
          <EmptyState icon={ListVideo} title="An empty stage">
            <Button size="sm" className="h-8 text-xs" onClick={() => setTimelinePanel("presets")}>Browse presets</Button>
          </EmptyState>
        )}
      </div>

      {/* Validation strip */}
      {errors.length > 0 && (
        <div role="status" className="space-y-0.5 border-t border-border bg-card px-4 py-2 text-xs text-warning">
          {errors.map((e, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className={cn("w-1.5 h-1.5 rounded-full", e.level === "error" ? "bg-destructive" : "bg-warning")} />
              {e.message}
            </div>
          ))}
        </div>
      )}

      {/* Transport + DialKit timeline — one card. The dock is portaled to
          <body>; DialTimelineBridge aligns it over the slot below. */}
      <div className="flex flex-col gap-2 border-t border-border bg-card px-4 pb-3 pt-2.5">
        <div className="flex items-center gap-3">
          <PlayKey playing={isPlaying} onClick={toggle} disabled={!canPlay} />
          <IconButton label="Play from the start" side="top" className="rounded-full" onClick={restart} disabled={!canPlay}>
            <SkipBack className="h-4 w-4" />
          </IconButton>
          <Scrubber time={currentTime} total={totalDisplay} onScrub={handleScrub} disabled={!canPlay} />
          <span className="hidden sm:block"><TimeReadout time={currentTime} total={layout.totalDuration} /></span>
          <Segmented
            label="Playback speed"
            size="sm"
            value={String(speed) as (typeof SPEEDS)[number]["value"]}
            options={SPEEDS}
            onChange={(v) => setSpeed(Number(v))}
            className="hidden w-[132px] sm:grid"
          />
        </div>

        {/* Reserved slot — the portaled dock is aligned on top of this */}
        <div ref={dockSlotRef} className="w-full min-h-[var(--dial-tl-h,0px)]" />
      </div>
    </div>
  )
}
