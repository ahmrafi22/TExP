"use client"

import { useCallback, useEffect, useRef } from "react"
import { resetAndPrepareElement, resolveTargets, runTextTween } from "@/lib/animation-engine"
import { resolvePreset } from "@/lib/defaults"
import { ANIMATION_PRESETS } from "@/lib/presets"

/** Lets any piece of text on the page perform a preset at full size. GSAP owns its children from the first play on. */
export function usePlay<T extends HTMLElement>(text: string) {
  const ref = useRef<T>(null)
  const tween = useRef<gsap.core.Tween | null>(null)

  const stop = useCallback(() => {
    tween.current?.kill()
    tween.current = null
    const el = ref.current
    if (!el) return
    el.removeAttribute("style")
    el.textContent = text
  }, [text])

  const play = useCallback((presetId: string, onDone?: () => void) => {
    const el = ref.current
    const preset = ANIMATION_PRESETS.find((p) => p.id === presetId)
    if (!el || !preset) return
    stop()
    const { animationConfig, splitTextConfig } = resolvePreset(preset)
    resetAndPrepareElement(el, {}, text, splitTextConfig)
    const targets = resolveTargets(el, splitTextConfig)
    if (!targets) return
    tween.current = runTextTween(targets, { ...animationConfig, repeat: Math.max(0, Math.min(animationConfig.repeat, 3)) }, splitTextConfig, () => {
      stop()
      onDone?.()
    })
  }, [stop, text])

  useEffect(() => () => { tween.current?.kill() }, [])

  return { ref, play, stop }
}

export const wantsLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
