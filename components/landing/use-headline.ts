"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import gsap from "gsap"
import { wantsLessMotion } from "@/components/landing/use-play"
import { resetAndPrepareElement, resolveTargets, runTextTween } from "@/lib/animation-engine"
import { resolvePreset } from "@/lib/defaults"
import { ANIMATION_PRESETS } from "@/lib/presets"

/** How far each echo runs behind the one in front, in seconds. */
const LAG = 0.055

interface Take {
  id: string
  layers: gsap.core.Tween[]
  duration: number
  clock: gsap.core.Tween
}

/**
 * Plays one preset on a stack of identical headlines. Each layer runs a little
 * later than the one before it, so the layers behind show where the letters
 * just were. One clock drives them all, which is what makes it scrubbable.
 */
export function useHeadline(text: string, first: string, onTime: (progress: number, seconds: number) => void) {
  const stack = useRef<HTMLSpanElement>(null)
  const take = useRef<Take | null>(null)
  const report = useRef(onTime)
  report.current = onTime
  const [effect, setEffect] = useState(first)
  // Starts true: the CSS entrance is already under way when this mounts
  const [moving, setMoving] = useState(true)

  useEffect(() => {
    const timer = window.setTimeout(() => { if (!take.current) setMoving(false) }, wantsLessMotion() ? 0 : 1300)
    return () => {
      window.clearTimeout(timer)
      take.current?.clock.kill()
      take.current?.layers.forEach((layer) => layer.kill())
      take.current = null
    }
  }, [])

  const load = useCallback((id: string) => {
    if (take.current?.id === id) return take.current
    const preset = ANIMATION_PRESETS.find((p) => p.id === id)
    if (!stack.current || !preset) return null
    take.current?.clock.kill()
    take.current?.layers.forEach((layer) => layer.kill())

    const { animationConfig, splitTextConfig } = resolvePreset(preset)
    const layers = [...stack.current.children].flatMap((layer) => {
      const el = layer.firstElementChild as HTMLElement
      resetAndPrepareElement(el, {}, text, splitTextConfig)
      const targets = resolveTargets(el, splitTextConfig)
      return targets ? [runTextTween(targets, animationConfig, splitTextConfig).pause(0)] : []
    })
    if (!layers.length) return null

    const duration = layers[0].totalDuration() + LAG * (layers.length - 1)
    const state = { t: 0 }
    const clock = gsap.to(state, {
      t: duration,
      duration,
      ease: "none",
      paused: true,
      onUpdate: () => {
        layers.forEach((layer, i) => layer.totalTime(Math.max(0, state.t - i * LAG)))
        report.current(state.t / duration, state.t)
      },
      onComplete: () => setMoving(false),
    })
    setEffect(id)
    return (take.current = { id, layers, duration, clock })
  }, [text])

  const play = useCallback((id: string) => {
    const loaded = load(id)
    if (!loaded) return
    setMoving(true)
    loaded.clock.play(0)
  }, [load])

  const scrub = useCallback((progress: number) => {
    const loaded = load(take.current?.id ?? first)
    if (!loaded) return
    setMoving(progress < 1)
    loaded.clock.pause().progress(Math.min(1, Math.max(0, progress)))
  }, [first, load])

  /** Let go of the playhead and it runs on to the end, so the line is never left half said. */
  const release = useCallback(() => {
    take.current?.clock.play()
  }, [])

  return { stack, effect, moving, play, scrub, release }
}
