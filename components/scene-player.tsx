"use client"

import { useEffect, useRef } from "react"
import type { SharedDocument } from "@/lib/document"
import { buildScene, type Scene } from "@/lib/scene"

/** Plays a document when it scrolls into view, and again whenever `playKey` changes. */
export default function ScenePlayer({ doc, playKey, label }: { doc: SharedDocument; playKey: number; label: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let scene: Scene | null = null
    let seen: IntersectionObserver | null = null
    let live = true
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches && playKey === 0
    // Type set in the fallback font would jump once the real one arrives
    void document.fonts.ready.then(() => {
      if (!live) return
      scene = buildScene(host, doc)
      if (still) {
        scene.timeline.progress(1)
        return
      }
      seen = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return
        scene?.timeline.play(0)
        seen?.disconnect()
      }, { threshold: 0.4 })
      seen.observe(host)
    })
    return () => {
      live = false
      seen?.disconnect()
      scene?.destroy()
    }
  }, [doc, playKey])

  return <div ref={hostRef} role="img" aria-label={label} className="absolute inset-0 text-canvas-text" />
}
