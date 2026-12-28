"use client"

import type { CSSProperties } from "react"
import { Pause, Play } from "lucide-react"
import { Tip } from "@/components/tip"

/** The lime key. Same size, same place in the row, in both modes. */
export function PlayKey({ playing, onClick, disabled }: { playing: boolean; onClick: () => void; disabled?: boolean }) {
  const label = playing ? "Pause" : "Play"
  return (
    <Tip label={label} keys="Space" side="top">
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="key-primary mb-[3px] flex h-9 w-[92px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-45"
      >
        {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
        {label}
      </button>
    </Tip>
  )
}

export function Scrubber({ time, total, onScrub, disabled }: { time: number; total: number; onScrub: (time: number) => void; disabled?: boolean }) {
  const max = Math.max(0.001, total)
  const value = Math.min(time, max)
  return (
    <input
      type="range"
      aria-label="Scrub"
      min={0}
      max={max}
      step={0.01}
      value={value}
      disabled={disabled}
      onChange={(e) => onScrub(parseFloat(e.target.value))}
      className="scrubber min-w-16 flex-1"
      style={{ "--p": `${(value / max) * 100}%` } as CSSProperties}
    />
  )
}

/** "0.82 / 1.60s". Fixed width, so the row never shifts while it counts. */
export function TimeReadout({ time, total }: { time: number; total: number }) {
  const all = Number.isFinite(total) ? `${total.toFixed(2)}s` : "∞"
  return (
    <span className="shrink-0 whitespace-nowrap font-mono text-[11px] text-muted-foreground tnum">
      <span className="inline-block min-w-[4ch] text-right text-foreground">{time.toFixed(2)}</span>
      {" / "}
      <span className="inline-block min-w-[5ch]">{all}</span>
    </span>
  )
}
