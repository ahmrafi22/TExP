"use client"

import { useEffect, useMemo, useRef, type ComponentPropsWithoutRef } from "react"
import type { AnimationConfig, SplitTextConfig } from "@/types/animation"
import { resetAndPrepareElement, resolveTargets, runTextTween } from "@/lib/animation-engine"
import { defaultAnimationConfig, defaultSplitTextConfig } from "@/lib/defaults"
import { cn } from "@/lib/utils"

type PreviewConfig = Partial<Omit<AnimationConfig, "customStyles">>

const shrink = (n: number | string | undefined) => (typeof n === "number" ? n * 0.35 : n ?? 0)

/** Same recipe, scaled down to travel inside a small tile and never loop on. */
function toTileScale(config: PreviewConfig): AnimationConfig {
  const repeat = config.repeat ?? 0
  return {
    ...defaultAnimationConfig,
    ...config,
    x: shrink(config.x),
    y: shrink(config.y),
    duration: Math.min(config.duration ?? 1, 1),
    delay: 0,
    repeat: repeat < 0 ? 2 : Math.min(repeat, 3),
    fromValues: { ...defaultAnimationConfig.fromValues, ...config.fromValues, x: shrink(config.fromValues?.x), y: shrink(config.fromValues?.y) },
  }
}

/** Lets a piece of text perform an effect on demand, through the same engine as the canvas. */
export function usePerformance(text: string, config: PreviewConfig, split?: Partial<SplitTextConfig>) {
  const textRef = useRef<HTMLSpanElement>(null)
  const tweenRef = useRef<gsap.core.Tween | null>(null)
  const restTimer = useRef(0)
  const recipe = useMemo(
    () => ({ config: toTileScale(config), split: { ...defaultSplitTextConfig, ...split, spread: (split?.spread ?? 0) * 0.6 } }),
    [config, split],
  )

  const rest = () => {
    window.clearTimeout(restTimer.current)
    tweenRef.current?.kill()
    tweenRef.current = null
    const el = textRef.current
    if (!el) return
    el.removeAttribute("style")
    el.textContent = text
  }

  const perform = () => {
    const el = textRef.current
    if (!el || tweenRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    resetAndPrepareElement(el, {}, text, recipe.split)
    const targets = resolveTargets(el, recipe.split)
    if (targets) tweenRef.current = runTextTween(targets, recipe.config, recipe.split, () => {
      restTimer.current = window.setTimeout(rest, 260)
    })
  }

  useEffect(() => () => {
    window.clearTimeout(restTimer.current)
    tweenRef.current?.kill()
  }, [])

  // GSAP owns the text's children, so React is told once and then stays out
  return { textRef, perform, rest, html: text.replace(/&/g, "&amp;").replace(/</g, "&lt;") }
}

interface MotionButtonProps extends Omit<ComponentPropsWithoutRef<"button">, "children"> {
  text: string
  config: PreviewConfig
  split?: Partial<SplitTextConfig>
  textClassName?: string
}

/** A button that performs its own name: hover or focus it and the label plays the animation it applies. */
export default function MotionButton({ text, config, split, className, textClassName, onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: MotionButtonProps) {
  const { textRef, perform, rest, html } = usePerformance(text, config, split)
  return (
    <button
      type="button"
      aria-label={text}
      className={cn("cursor-pointer overflow-hidden", className)}
      onPointerEnter={(e) => { perform(); onPointerEnter?.(e) }}
      onPointerLeave={(e) => { rest(); onPointerLeave?.(e) }}
      onFocus={(e) => { perform(); onFocus?.(e) }}
      onBlur={(e) => { rest(); onBlur?.(e) }}
      {...props}
    >
      <span ref={textRef} aria-hidden className={cn("inline-block whitespace-nowrap", textClassName)} dangerouslySetInnerHTML={{ __html: html }} />
    </button>
  )
}
