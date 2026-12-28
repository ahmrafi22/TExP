"use client"

import type { PointerEvent, ReactNode } from "react"

/** The pointer is a lamp: every tile edge near it catches some light (see .lit in globals.css). */
export default function LitGrid({ className, children }: { className?: string; children: ReactNode }) {
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return
    const tiles = [...event.currentTarget.querySelectorAll<HTMLElement>(".lit")]
    const boxes = tiles.map((tile) => tile.getBoundingClientRect())
    tiles.forEach((tile, i) => {
      tile.style.setProperty("--lx", `${event.clientX - boxes[i].left}px`)
      tile.style.setProperty("--ly", `${event.clientY - boxes[i].top}px`)
    })
  }
  return <div className={className} onPointerMove={onPointerMove}>{children}</div>
}
