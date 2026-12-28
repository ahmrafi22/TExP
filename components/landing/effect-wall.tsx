"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { useInView } from "motion/react"
import { usePerformance } from "@/components/motion-preview"
import { wantsLessMotion } from "@/components/landing/use-play"
import { ANIMATION_PRESETS } from "@/lib/presets"
import type { Preset } from "@/types/animation"

const PLAYS = 16
// A stride through the list, so neighbours on the wall never move alike
const WALL = Array.from({ length: 28 }, (_, i) => ANIMATION_PRESETS[(i * 17) % ANIMATION_PRESETS.length])

/** A leaning wall of effects. A few perform when it comes into view; the rest wait for the pointer. */
export default function EffectWall() {
  const wall = useRef<HTMLDivElement>(null)
  const inView = useInView(wall, { amount: 0.4 })
  const cues = useRef<(() => void)[]>([])
  const played = useRef(0)

  useEffect(() => {
    if (!inView || wantsLessMotion()) return
    const timer = window.setInterval(() => {
      if (played.current >= PLAYS) return window.clearInterval(timer)
      cues.current[(played.current++ * 11 + 5) % WALL.length]?.()
    }, 420)
    return () => window.clearInterval(timer)
  }, [inView])

  return (
    <div ref={wall} className="effect-wall absolute inset-0 overflow-hidden">
      <div className="effect-wall-plane grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {WALL.map((preset, i) => <WallKey key={preset.id} preset={preset} cue={(perform) => { cues.current[i] = perform }} />)}
      </div>
    </div>
  )
}

function WallKey({ preset, cue }: { preset: Preset; cue: (perform: () => void) => void }) {
  const { textRef, perform, rest, html } = usePerformance(preset.name, preset.animationConfig, preset.splitTextConfig)
  useEffect(() => cue(perform))
  return (
    <Link
      href={`/effects/${preset.id}`}
      aria-label={preset.name}
      onPointerEnter={perform}
      onPointerLeave={rest}
      onFocus={perform}
      onBlur={rest}
      className="key flex h-[74px] items-center justify-center overflow-hidden rounded-lg px-2"
    >
      <span ref={textRef} aria-hidden className="inline-block whitespace-nowrap text-[15px] font-semibold" dangerouslySetInnerHTML={{ __html: html }} />
    </Link>
  )
}
