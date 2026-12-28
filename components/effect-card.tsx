"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { usePerformance } from "@/components/motion-preview"
import type { Effect } from "@/lib/effects"
import { ANIMATION_PRESETS } from "@/lib/presets"

/** A gallery tile whose title performs the effect: once on arrival, then on hover or focus. */
export default function EffectCard({ effect }: { effect: Effect }) {
  const preset = ANIMATION_PRESETS.find((p) => p.id === effect.slug)!
  const { textRef, perform, rest, html } = usePerformance(effect.name, preset.animationConfig, preset.splitTextConfig)
  const cardRef = useRef<HTMLAnchorElement>(null)
  const performRef = useRef(perform)
  performRef.current = perform

  useEffect(() => {
    const card = cardRef.current
    if (!card) return
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      performRef.current()
      seen.disconnect()
    }, { threshold: 0.8 })
    seen.observe(card)
    return () => seen.disconnect()
  }, [])

  return (
    <Link
      ref={cardRef}
      href={`/effects/${effect.slug}`}
      onPointerEnter={perform}
      onPointerLeave={rest}
      onFocus={perform}
      onBlur={rest}
      className="key flex flex-col overflow-hidden rounded-lg"
    >
      <span className="well flex h-32 items-center justify-center overflow-hidden px-4">
        <span className="sr-only">{effect.name}</span>
        <span ref={textRef} aria-hidden className="inline-block whitespace-nowrap text-2xl font-bold text-foreground" dangerouslySetInnerHTML={{ __html: html }} />
      </span>
      <span className="px-4 py-3 text-[13px] text-muted-foreground">{effect.description}</span>
    </Link>
  )
}
