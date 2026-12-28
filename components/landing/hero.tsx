"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { useMotionValueEvent, useSpring } from "motion/react"
import { useHeadline } from "@/components/landing/use-headline"
import { wantsLessMotion } from "@/components/landing/use-play"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { cn } from "@/lib/utils"

const HEADLINE = "Make words move."
// None with a random order: the echoes have to retrace the same steps
const PLAYABLE = ["page-turn", "couture", "domino", "rack-focus", "pendant", "ribbon"].map((id) => ANIMATION_PRESETS.find((p) => p.id === id)!)
const LAYERS = [0, 1, 2, 3]

// Painted by CSS alone, so the headline moves before any script has loaded.
// One object for good: React would rewrite the letters if it changed between renders.
const ENTRANCE = { __html: HEADLINE.split(" ").map((word, i) => `<span class="rise"><span style="--i:${i}">${word}</span></span>`).join(" ") }

/** The headline is the demo: play it with a key, or take hold of it and drag through time. */
export default function Hero({ effectCount }: { effectCount: number }) {
  const rulerRef = useRef<HTMLInputElement>(null)
  const readoutRef = useRef<HTMLSpanElement>(null)
  const { stack, effect, moving, play, scrub, release } = useHeadline(HEADLINE, PLAYABLE[0].id, (progress, seconds) => {
    if (rulerRef.current) rulerRef.current.value = String(progress)
    if (readoutRef.current) readoutRef.current.textContent = `${seconds.toFixed(2)}s`
  })
  useLean(stack)

  // Links made before the studio moved to its own address still open there
  useEffect(() => {
    if (/^#[spt]=/.test(location.hash)) location.replace(`/studio${location.hash}`)
  }, [])

  const scrubTo = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    scrub((event.clientX - box.left) / box.width)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <div className="relative [container-type:inline-size]">
        <h1 className="headline text-foreground">
          <span className="sr-only">{HEADLINE}</span>
          <span
            ref={stack}
            aria-hidden
            data-moving={moving}
            className="headline-stack"
            onPointerDown={(e) => {
              if (e.button !== 0) return
              e.currentTarget.setPointerCapture(e.pointerId)
              scrubTo(e)
            }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) scrubTo(e) }}
            onLostPointerCapture={release}
          >
            {LAYERS.map((depth) => (
              <span key={depth} className="headline-layer" style={{ "--depth": depth } as React.CSSProperties}>
                {/* GSAP owns this one's transform, so the layer around it holds the offset */}
                <span className="block" dangerouslySetInnerHTML={ENTRANCE} />
              </span>
            ))}
          </span>
        </h1>

        <div className="mt-7 min-[1152px]:absolute min-[1152px]:bottom-3 min-[1152px]:right-0 min-[1152px]:mt-0 min-[1152px]:w-[400px]">
          <p className="max-w-[44ch] text-pretty text-[17px] leading-relaxed text-muted-foreground">
            A studio for GSAP text animation. Pick an effect, shape it by eye, then take the code or a video. No account needed.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link href="/studio" className="key-primary mb-[3px] flex h-11 items-center rounded-md px-5 text-[15px] font-semibold">Open the studio</Link>
            <Link href="/effects" className="key mb-[3px] flex h-11 items-center rounded-md px-5 text-[15px] font-medium">Browse {effectCount} effects</Link>
          </div>
        </div>
      </div>

      <div className="mt-8 lg:mt-6">
        <input
          ref={rulerRef}
          type="range"
          aria-label="Scrub the headline"
          min={0}
          max={1}
          step={0.001}
          defaultValue={1}
          onChange={(e) => scrub(Number(e.target.value))}
          onPointerUp={release}
          className="headline-ruler"
        />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <div role="group" aria-label="Play the headline with" className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
            {PLAYABLE.map((preset) => {
              const on = moving && effect === preset.id
              return (
                <button key={preset.id} type="button" onClick={() => play(preset.id)} className="key flex h-10 cursor-pointer items-center gap-2 rounded-md px-3 text-[13px] font-medium">
                  <span className="led" data-on={on} />
                  <span className={cn("truncate", on ? "text-foreground" : "text-muted-foreground")}>{preset.name}</span>
                </button>
              )
            })}
          </div>
          <p className="ml-auto flex items-center gap-4 text-[13px] text-muted-foreground max-sm:ml-0">
            Drag the headline to scrub it
            <span ref={readoutRef} aria-hidden className="w-[5ch] text-right font-mono text-xs tnum" />
          </p>
        </div>
      </div>
    </div>
  )
}

/** The echoes slide out from behind the headline, away from the pointer, like a shadow from a moving lamp. */
function useLean(ref: React.RefObject<HTMLElement | null>) {
  const lean = { duration: 700, bounce: 0 }
  const x = useSpring(0, lean)
  const y = useSpring(0, lean)
  useMotionValueEvent(x, "change", (v) => ref.current?.style.setProperty("--mx", v.toFixed(3)))
  useMotionValueEvent(y, "change", (v) => ref.current?.style.setProperty("--my", v.toFixed(3)))

  useEffect(() => {
    if (wantsLessMotion()) return
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.scrollY > window.innerHeight) return
      x.set((e.clientX / window.innerWidth) * 2 - 1)
      y.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => window.removeEventListener("pointermove", onMove)
  }, [x, y])
}
