"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowRight, Pause, Play, Type } from "lucide-react"
import { useMotionValueEvent, useScroll, useSpring } from "motion/react"
import { SliderField } from "@/components/dial-controls"
import CopyKey from "@/components/landing/copy-key"
import { wantsLessMotion } from "@/components/landing/use-play"
import MotionButton from "@/components/motion-preview"
import Segmented from "@/components/segmented"
import { documentFromPreset, encodeLink, type TextDocument } from "@/lib/document"
import { highlight } from "@/lib/highlight"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { buildScene, type Scene } from "@/lib/scene"
import { cn } from "@/lib/utils"
import type { SplitTextConfig } from "@/types/animation"
import { generateCode } from "@/utils/code-generator"

const EFFECTS = ["couture", "page-turn", "odometer", "domino", "pendant", "split-flap", "rack-focus", "sliding-doors", "revolve", "ribbon"]
  .map((id) => ANIMATION_PRESETS.find((p) => p.id === id)!)
const FIRST_TEXT = "Opening night"
const PIECES = [{ value: "chars", label: "Letters" }, { value: "words", label: "Words" }] as const

/** The part of the export that does the work, without imports and setup. */
function excerpt(code: string) {
  const lines = code.split("\n")
  const from = lines.findIndex((l) => l.trim().startsWith("const split"))
  const to = lines.findLastIndex((l) => l === "  });")
  return lines.slice(Math.max(0, from), to + 1).map((l) => l.replace(/^ {2}/, "")).join("\n")
}

/**
 * A small working studio, pulled apart in space. Scrolling to it brings the
 * layers together (--t runs from 0 to 1); globals.css holds the geometry.
 */
export default function LiveStudio() {
  const rootRef = useRef<HTMLDivElement>(null)
  useAssembly(rootRef)

  const [effectId, setEffectId] = useState(EFFECTS[0].id)
  const [text, setText] = useState(FIRST_TEXT)
  const [tune, setTune] = useState<{ duration?: number; stagger?: number; type?: SplitTextConfig["type"] }>({})

  const doc = useMemo<TextDocument>(() => {
    const base = documentFromPreset(effectId, text || " ")!
    const split = base.splitTextConfig
    return {
      ...base,
      animationConfig: {
        ...base.animationConfig,
        duration: tune.duration ?? base.animationConfig.duration,
        customStyles: { ...base.animationConfig.customStyles, fontSize: "clamp(2.25rem, 5.4vw, 4rem)", fontWeight: "extrabold", letterSpacing: "tight", lineHeight: "tight" },
      },
      splitTextConfig: { ...split, stagger: tune.stagger ?? split.stagger, type: tune.type ?? split.type },
    }
  }, [effectId, text, tune])

  const code = useMemo(() => excerpt(generateCode({ ...doc, framework: "vanilla", language: "js" }).animation), [doc])

  // The tour runs through the list once, until the visitor takes over
  const touring = useRef(true)
  const takeOver = () => { touring.current = false }
  const player = usePlayer(doc, () => {
    if (!touring.current) return
    const next = EFFECTS[EFFECTS.findIndex((e) => e.id === effectId) + 1]
    if (next) pick(next.id)
    else touring.current = false
  })
  const pick = (id: string) => {
    setTune({})
    setEffectId(id)
  }

  const openStudio = async (event: React.MouseEvent) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    window.location.assign(`/studio${await encodeLink({ mode: "text", text: { ...doc, animationConfig: { ...doc.animationConfig, customStyles: { ...doc.animationConfig.customStyles, fontSize: "6xl" } } } })}`)
  }

  const panel = "slab rounded-lg bg-card shadow-[0_0_0_1px_var(--border),var(--shadow-slab)]"

  return (
    <div ref={rootRef} className="exploded relative mx-auto mt-14 max-w-6xl px-4 sm:px-6 lg:mt-16">
      <div className="exploded-body relative grid gap-3 lg:h-[600px] lg:grid-cols-[232px_minmax(0,1fr)_330px]">
        <div aria-hidden className="exploded-floor canvas-grid" />
        <div aria-hidden className="slab absolute -inset-3 rounded-xl bg-background shadow-[0_0_0_1px_var(--border)] [--z:0px]" />

        <section aria-label="Effects" className={cn(panel, "order-2 p-3 [--z:120px] lg:order-none")}>
          <h3 className="px-1 pb-2.5 text-[13px] font-semibold">Effects</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5 lg:grid-cols-2">
            {EFFECTS.map((effect) => (
              <MotionButton
                key={effect.id}
                text={effect.name}
                config={effect.animationConfig}
                split={effect.splitTextConfig}
                aria-pressed={effect.id === effectId}
                onClick={() => {
                  takeOver()
                  if (effect.id === effectId && !Object.keys(tune).length) player.play()
                  else pick(effect.id)
                }}
                className={cn("key h-[58px] rounded-lg px-1 lg:h-[92px]", effect.id === effectId && "outline-2 -outline-offset-2 outline-ring")}
                textClassName="text-xs font-semibold"
              />
            ))}
          </div>
        </section>

        <div className="relative order-1 h-[380px] [transform-style:preserve-3d] lg:order-none lg:h-auto">
          <div className="slab stage canvas-grid absolute inset-0 overflow-hidden rounded-lg bg-canvas-bg shadow-[0_0_0_1px_var(--border)] [--z:50px]">
            <div ref={player.hostRef} role="img" aria-label={`${text}, animated with ${EFFECTS.find((e) => e.id === effectId)!.name}`} className="absolute inset-0 text-canvas-text" />
          </div>
          <label className="slab float-plane absolute left-1/2 top-3 flex h-11 w-[min(340px,calc(100%-24px))] items-center gap-2.5 rounded-lg px-3.5 outline-2 outline-transparent focus-within:outline-ring [--x:-50%] [--z:170px]">
            <Type aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="sr-only">Your text</span>
            <input
              value={text}
              maxLength={40}
              onChange={(e) => { takeOver(); setText(e.target.value) }}
              className="min-w-0 flex-1 bg-transparent text-sm outline-none!"
            />
            {text === FIRST_TEXT && <span className="shrink-0 text-xs text-muted-foreground">Type your own</span>}
          </label>
          <div className="slab float-plane absolute inset-x-3 bottom-3 flex h-14 items-center gap-3 rounded-full px-2.5 [--z:200px]">
            <button
              type="button"
              onClick={() => { takeOver(); player.toggle() }}
              className="key flex h-9 w-[92px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold"
            >
              {player.playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              {player.playing ? "Pause" : "Play"}
            </button>
            <input ref={player.scrubRef} type="range" aria-label="Scrub" min={0} max={1} step={0.001} defaultValue={0} onChange={(e) => { takeOver(); player.scrub(Number(e.target.value)) }} className="scrubber min-w-10 flex-1" />
            <span ref={player.readoutRef} className="hidden w-[5ch] shrink-0 text-right font-mono text-[11px] text-muted-foreground tnum sm:block">0.00s</span>
            <a href={`/studio#p=${effectId}`} onClick={openStudio} className="key mr-0.5 flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium">
              <span className="max-sm:sr-only">Open in studio</span> <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="order-3 flex min-w-0 flex-col gap-3 [transform-style:preserve-3d] lg:order-none">
          <section aria-label="Motion" className={cn(panel, "p-3 [--z:150px]")}>
            <h3 className="px-1 pb-2.5 text-[13px] font-semibold">Motion</h3>
            <div className="flex flex-col gap-1.5">
              <SliderField label="Duration" value={doc.animationConfig.duration} min={0.2} max={3} step={0.1} suffix="s" onChange={(duration) => { takeOver(); setTune((t) => ({ ...t, duration })) }} />
              <SliderField label="Gap between pieces" value={doc.splitTextConfig.stagger} min={0} max={0.3} step={0.005} suffix="s" onChange={(stagger) => { takeOver(); setTune((t) => ({ ...t, stagger })) }} />
              <Segmented label="Move by" value={doc.splitTextConfig.type === "words" ? "words" : "chars"} options={PIECES} onChange={(type) => { takeOver(); setTune((t) => ({ ...t, type })) }} />
            </div>
          </section>
          <section aria-label="Code" className="slab code-panel flex min-h-64 min-w-0 flex-1 flex-col rounded-lg shadow-[0_0_0_1px_oklch(1_0_0/0.08),var(--shadow-slab)] [--z:250px]">
            <div className="flex h-11 shrink-0 items-center justify-between pl-4 pr-2">
              <h3 className="text-[13px] font-semibold">Code</h3>
              <CopyKey text={code} label="Copy" />
            </div>
            <pre tabIndex={0} aria-label="Exported code" className="custom-scrollbar min-h-0 flex-1 overflow-auto px-4 pb-4 font-mono text-[11.5px] leading-[1.7]">{highlight(code)}</pre>
          </section>
        </div>
      </div>
    </div>
  )
}

/** Writes how far the studio has come together, and where the pointer is, as CSS variables. */
function useAssembly(rootRef: React.RefObject<HTMLDivElement | null>) {
  const { scrollY } = useScroll()
  const lean = { duration: 600, bounce: 0 }
  const x = useSpring(0, lean)
  const y = useSpring(0, lean)
  const set = (name: string, value: number) => rootRef.current?.style.setProperty(name, value.toFixed(4))

  const assemble = () => {
    const root = rootRef.current
    if (!root) return
    // Together by the time it fills the screen, whatever the screen's height
    const end = Math.max(1, root.offsetTop - window.innerHeight * 0.1)
    const p = Math.min(1, Math.max(0, window.scrollY / end))
    set("--t", p * p * (3 - 2 * p))
  }
  useMotionValueEvent(scrollY, "change", assemble)
  useMotionValueEvent(x, "change", (v) => set("--mx", v))
  useMotionValueEvent(y, "change", (v) => set("--my", v))

  useEffect(() => {
    assemble()
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      x.set((e.clientX / window.innerWidth) * 2 - 1)
      y.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener("resize", assemble)
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("resize", assemble)
      window.removeEventListener("pointermove", onMove)
    }
    // The handlers only read refs and motion values
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

/** Plays a document on a stage: on arrival, on demand, and shortly after each change. */
function usePlayer(doc: TextDocument, onFinish: () => void) {
  const hostRef = useRef<HTMLDivElement>(null)
  const scrubRef = useRef<HTMLInputElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const scene = useRef<Scene | null>(null)
  const visible = useRef(false)
  const finish = useRef(onFinish)
  finish.current = onFinish
  const [playing, setPlaying] = useState(false)

  const show = () => {
    const s = scene.current
    if (!s) return
    const p = s.timeline.progress()
    if (scrubRef.current) {
      scrubRef.current.value = String(p)
      scrubRef.current.style.setProperty("--p", `${p * 100}%`)
    }
    if (readoutRef.current) readoutRef.current.textContent = `${s.timeline.time().toFixed(2)}s`
  }
  const play = () => {
    scene.current?.timeline.play(0)
    setPlaying(true)
  }
  const pause = () => {
    scene.current?.timeline.pause()
    setPlaying(false)
  }

  useEffect(() => {
    let live = true
    let timer = 0
    void document.fonts.ready.then(() => {
      const host = hostRef.current
      if (!live || !host) return
      const s = buildScene(host, { mode: "text", text: doc })
      scene.current = s
      s.timeline.eventCallback("onUpdate", show)
      s.timeline.eventCallback("onComplete", () => {
        setPlaying(false)
        // Long enough to read before the next one takes the stage
        timer = window.setTimeout(() => { if (visible.current) finish.current() }, 1300)
      })
      // Shown finished first, without announcing that it finished
      s.timeline.progress(1, true).pause()
      // A beat, so dragging a slider doesn't restart it on every step
      if (visible.current && !wantsLessMotion()) timer = window.setTimeout(play, 160)
      show()
    })
    return () => {
      live = false
      window.clearTimeout(timer)
      scene.current?.destroy()
      scene.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const seen = new IntersectionObserver(([entry]) => {
      const was = visible.current
      visible.current = entry.isIntersecting
      if (entry.isIntersecting && !was && !wantsLessMotion()) play()
      if (!entry.isIntersecting && was) pause()
    }, { threshold: 0.6 }) // not while the headline above still has the floor
    seen.observe(host)
    return () => seen.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return {
    hostRef,
    scrubRef,
    readoutRef,
    playing,
    play,
    toggle: () => {
      const s = scene.current
      if (!s) return
      if (playing) return pause()
      if (s.timeline.progress() >= 1) return play()
      s.timeline.play()
      setPlaying(true)
    },
    scrub: (p: number) => {
      pause()
      scene.current?.timeline.progress(p)
      show()
    },
  }
}
