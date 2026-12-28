"use client"

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { useInView } from "motion/react"
import { wantsLessMotion } from "@/components/landing/use-play"

type Curve = [number, number, number, number]
const FROM: Curve = [0.3, 0, 0.1, 1]
const GHOSTS = 14
/** The plot is twice as wide as it is tall, to suit the tile. */
const WIDE = 200
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Where the curve is at a given moment, solving x for time by halving. */
function valueAt([x1, y1, x2, y2]: Curve, time: number) {
  const at = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (at(mid, x1, x2) < time) lo = mid
    else hi = mid
  }
  return at(lo, y1, y2)
}

/** Drag a handle and the spacing below changes with it: wide gaps are speed. */
export default function CurveDemo() {
  const [curve, setCurve] = useState<Curve>(FROM)
  const svg = useRef<SVGSVGElement>(null)
  const runner = useRef<HTMLSpanElement>(null)
  const inView = useInView(svg, { amount: 0.6, once: true })
  const [x1, y1, x2, y2] = curve

  const run = (c: Curve) => {
    const el = runner.current
    if (!el || wantsLessMotion()) return
    el.getAnimations().forEach((a) => a.cancel())
    el.animate([{ left: "0%" }, { left: "100%" }], { duration: 1100, easing: `cubic-bezier(${c.join()})`, fill: "both" })
  }
  useEffect(() => { if (inView) run(FROM) }, [inView])

  const move = (handle: 0 | 2, x: number, y: number) => {
    const next = [...curve] as Curve
    next[handle] = clamp(x, 0, 1)
    next[handle + 1] = clamp(y, -0.3, 1.4)
    setCurve(next)
    return next
  }

  const drag = (handle: 0 | 2) => ({
    onPointerDown: (e: PointerEvent<SVGGElement>) => e.currentTarget.setPointerCapture(e.pointerId),
    onPointerMove: (e: PointerEvent<SVGGElement>) => {
      const box = svg.current?.getScreenCTM()
      if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(box.inverse())
      move(handle, p.x / WIDE, 1 - p.y / 100)
    },
    onPointerUp: () => run(curve),
    onKeyDown: (e: KeyboardEvent<SVGGElement>) => {
      const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, 0.05], ArrowDown: [0, -0.05] }[e.key]
      if (!step) return
      e.preventDefault()
      run(move(handle, curve[handle] + step[0], curve[handle + 1] + step[1]))
    },
  })

  const knob = (handle: 0 | 2, x: number, y: number, name: string) => (
    <g
      role="slider"
      tabIndex={0}
      aria-label={`${name}, move with the arrow keys`}
      aria-valuenow={Number(y.toFixed(2))}
      aria-valuemin={-0.3}
      aria-valuemax={1.4}
      aria-valuetext={`${x.toFixed(2)} across, ${y.toFixed(2)} up`}
      transform={`translate(${x * WIDE} ${100 - y * 100})`}
      className="cursor-grab touch-none outline-none active:cursor-grabbing [&:focus-visible>.ring]:opacity-100"
      {...drag(handle)}
    >
      <circle r="14" fill="transparent" />
      <circle r="8" fill="none" stroke="var(--ring)" strokeWidth="1.5" className="ring opacity-0" />
      <circle r="4.6" fill="var(--key)" stroke="var(--foreground)" strokeWidth="1.6" />
    </g>
  )

  return (
    <div className="absolute inset-0 flex flex-col px-5 pt-5">
      <div className="well canvas-grid relative min-h-0 flex-1 rounded-lg">
        <svg ref={svg} viewBox="-34 -48 268 186" className="absolute inset-0 h-full w-full overflow-visible" aria-label="Easing curve">
          <path d="M0,100 H200 M0,0 H200" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 3" fill="none" />
          <path d={`M0,100 L${x1 * WIDE},${100 - y1 * 100} M${WIDE},0 L${x2 * WIDE},${100 - y2 * 100}`} stroke="var(--muted-foreground)" strokeWidth="1" fill="none" />
          <path d={`M0,100 C${x1 * WIDE},${100 - y1 * 100} ${x2 * WIDE},${100 - y2 * 100} ${WIDE},0`} stroke="var(--ring)" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {knob(0, x1, y1, "Start handle")}
          {knob(2, x2, y2, "End handle")}
        </svg>
        <span className="absolute left-3 top-2.5 font-mono text-[11px] text-muted-foreground tnum">{curve.map((n) => n.toFixed(2)).join("  ")}</span>
      </div>
      <div aria-hidden className="relative mx-5 h-14 shrink-0">
        {Array.from({ length: GHOSTS + 1 }, (_, i) => (
          <span key={i} className="absolute top-1/2 h-4 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/35" style={{ left: `${valueAt(curve, i / GHOSTS) * 100}%` }} />
        ))}
        <span ref={runner} className="key absolute left-0 top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-md" />
      </div>
    </div>
  )
}
