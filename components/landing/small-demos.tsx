"use client"

import { useEffect, useRef, useState } from "react"
import { Link2 } from "lucide-react"
import { useInView } from "motion/react"
import CopyKey from "@/components/landing/copy-key"
import { usePlay, wantsLessMotion } from "@/components/landing/use-play"
import MotionButton from "@/components/motion-preview"
import { Switch } from "@/components/ui/switch"
import { documentFromPreset, encodeLink } from "@/lib/document"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { buildScene } from "@/lib/scene"
import { TIMELINE_PRESETS, buildPresetProject } from "@/lib/timeline-presets"
import { cn } from "@/lib/utils"

const presetOf = (id: string) => ANIMATION_PRESETS.find((p) => p.id === id)!

// ── Reduced motion ────────────────────────────────────────────────────────────

/** The same line for two visitors: one sees it move, one just reads it. */
export function CalmDemo() {
  const { ref, play, stop } = usePlay<HTMLSpanElement>("Welcome back")
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { amount: 0.6, once: true })
  const [calm, setCalm] = useState(false)

  useEffect(() => { if (inView && !wantsLessMotion()) play("unfurl") }, [inView, play])

  return (
    <div ref={box} className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-5">
      <span ref={ref} className="block text-[clamp(1.8rem,3vw,2.4rem)] font-bold tracking-tight">Welcome back</span>
      <label className="well flex cursor-pointer items-center gap-3 rounded-full py-2 pl-4 pr-2.5 text-[13px]">
        Visitor asks for less motion
        <Switch
          checked={calm}
          onCheckedChange={(on) => {
            setCalm(on)
            if (on) stop()
            else play("unfurl")
          }}
        />
      </label>
    </div>
  )
}

// ── Video ─────────────────────────────────────────────────────────────────────

const REEL = TIMELINE_PRESETS.find((p) => p.id === "editorial-stack")!
// The type hugs the left margin, so it stays in view behind the next frame
const MOMENTS = [0.2, 0.36, 0.5, 0.66, 1]

/** Five real frames of one sequence, drawn by the scene player at five moments. */
export function FramesDemo() {
  return (
    <div className="frames absolute inset-0 overflow-hidden" role="img" aria-label="Five frames from a rendered video">
      <div className="frames-strip">
        {MOMENTS.map((at, i) => <Frame key={at} at={at} index={i} />)}
      </div>
    </div>
  )
}

function Frame({ at, index }: { at: number; index: number }) {
  const host = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    let destroy = () => {}
    let live = true
    void document.fonts.ready.then(() => {
      if (!live || !host.current) return
      const scene = buildScene(host.current, { mode: "timeline", timeline: buildPresetProject(REEL) })
      scene.timeline.progress(at)
      destroy = scene.destroy
    })
    return () => {
      live = false
      destroy()
    }
  }, [at])
  return (
    <span className="frame bg-canvas-bg" style={{ "--i": index } as React.CSSProperties}>
      <span ref={host} className="absolute inset-0 text-canvas-text" />
    </span>
  )
}

// ── Share link ────────────────────────────────────────────────────────────────

/** A real link: opening it gives you this exact animation. */
export function LinkDemo() {
  const [hash, setHash] = useState("")
  useEffect(() => { void encodeLink({ mode: "text", text: documentFromPreset("unfurl", "Sent with a link")! }).then(setHash) }, [])
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-5">
      <div className="float-plane relative z-10 flex h-12 w-full items-center gap-2.5 rounded-lg pl-3.5 pr-1.5">
        <Link2 aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 overflow-hidden whitespace-nowrap font-mono text-xs text-muted-foreground [mask-image:linear-gradient(to_right,#000_70%,transparent)]">
          <span className="text-foreground">/studio</span>{hash}
        </span>
        <CopyKey text={async () => `${location.origin}/studio${hash}`} label="Copy" className="key shrink-0" />
      </div>
      {/* The rest of the address, spelled out: this is the animation */}
      <p aria-hidden className="mt-3 h-[72px] w-[86%] overflow-hidden break-all text-center font-mono text-[11px] leading-[1.65] text-muted-foreground/60 [mask-image:linear-gradient(#000,transparent)]">{hash.slice(3)}</p>
    </div>
  )
}

// ── Your own presets ──────────────────────────────────────────────────────────

export function MineDemo() {
  const [name, setName] = useState("Friday drop")
  const tile = "key h-[72px] rounded-lg px-2"
  return (
    <div className="absolute inset-0 flex flex-col justify-center gap-3 px-5 sm:px-8">
      <label className="well flex h-10 items-center gap-3 rounded-md px-3 text-[13px] outline-2 outline-transparent focus-within:outline-ring">
        <span className="shrink-0 text-muted-foreground">Name yours</span>
        <input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1 bg-transparent font-medium outline-none!" />
      </label>
      <div className="grid grid-cols-3 gap-2.5">
        <MotionButton text={name.trim() || "Untitled"} config={presetOf("elastic-pop").animationConfig} split={presetOf("elastic-pop").splitTextConfig} className={cn(tile, "outline-2 -outline-offset-2 outline-ring")} textClassName="text-[13px] font-semibold" />
        <MotionButton text="Soft landing" config={presetOf("gentle-rise").animationConfig} split={presetOf("gentle-rise").splitTextConfig} className={tile} textClassName="text-[13px] font-semibold" />
        <MotionButton text="Brand opener" config={presetOf("unfurl").animationConfig} split={presetOf("unfurl").splitTextConfig} className={tile} textClassName="text-[13px] font-semibold" />
      </div>
    </div>
  )
}

// ── Keyboard ──────────────────────────────────────────────────────────────────

const KEYS = [
  { cap: "Ctrl", code: ["Control", "Meta"], does: "Hold it with the others", wide: true },
  { cap: "K", code: ["k", "K"], does: "Search every effect and command" },
  { cap: "Z", code: ["z", "Z"], does: "Undo your last change" },
  { cap: "D", code: ["d", "D"], does: "Duplicate the selected track" },
  { cap: "?", code: ["?", "/"], does: "Show every shortcut" },
] as const
const SPACE = { cap: "Space", code: [" "], does: "Play or pause" } as const

/** Keycaps with travel. They follow the real keyboard while they're on screen. */
export function KeysDemo() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, { amount: 0.5 })
  const [down, setDown] = useState<ReadonlySet<string>>(new Set())
  const [last, setLast] = useState<string>(SPACE.does)

  useEffect(() => {
    if (!inView) return
    const find = (key: string) => [...KEYS, SPACE].find((k) => (k.code as readonly string[]).includes(key))
    const press = (e: KeyboardEvent) => {
      const key = find(e.key)
      if (!key || (e.target as HTMLElement).tagName === "INPUT") return
      setDown((d) => new Set(d).add(key.cap))
      setLast(key.does)
    }
    const lift = (e: KeyboardEvent) => {
      const key = find(e.key)
      if (key) setDown((d) => new Set([...d].filter((cap) => cap !== key.cap)))
    }
    const clear = () => setDown(new Set())
    window.addEventListener("keydown", press)
    window.addEventListener("keyup", lift)
    window.addEventListener("blur", clear)
    return () => {
      window.removeEventListener("keydown", press)
      window.removeEventListener("keyup", lift)
      window.removeEventListener("blur", clear)
    }
  }, [inView])

  const cap = (key: { cap: string; does: string; wide?: boolean }, className?: string) => (
    <button key={key.cap} type="button" data-down={down.has(key.cap)} onPointerDown={() => setLast(key.does)} onFocus={() => setLast(key.does)} className={cn("keycap", key.wide ? "w-[86px]" : "w-14", className)}>
      <span>{key.cap}</span>
    </button>
  )
  return (
    <div ref={box} className="absolute inset-0 flex flex-col items-center justify-center gap-5 overflow-hidden px-5">
      <div className="keyboard flex flex-col items-center gap-2.5">
        <div className="flex gap-2.5">{KEYS.map((key) => cap(key))}</div>
        {cap(SPACE, "w-[250px]")}
      </div>
      <p aria-live="polite" className="text-[13px] text-muted-foreground">{last}</p>
    </div>
  )
}
