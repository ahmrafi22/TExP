import type { CSSProperties } from "react"
import { buildPresetProject } from "@/lib/timeline-presets"
import { blockColorFor, computeLayout } from "@/utils/timeline-builder"
import type { MySequence } from "@/types/library"
import type { TimelinePreset } from "@/types/timeline"
import { cn } from "@/lib/utils"

interface Score {
  total: number
  bars: { left: number; width: number; color: string }[]
}

type Sequence = TimelinePreset | MySequence

/** A saved sequence is a finished project; a built-in one is a recipe for it. */
export const projectOf = (sequence: Sequence) => ("project" in sequence ? sequence.project : buildPresetProject(sequence))

// Keyed by the object, because a saved sequence can change and keep its id
const scores = new WeakMap<Sequence, Score>()

export function scoreFor(preset: Sequence): Score {
  const cached = scores.get(preset)
  if (cached) return cached
  const { entries, totalDuration } = computeLayout(projectOf(preset))
  const total = Number.isFinite(totalDuration) ? totalDuration : Math.max(...entries.map((e) => e.start + e.item.duration))
  const bars = [...entries]
    .sort((a, b) => a.item.order - b.item.order)
    .map((e, i) => ({ left: (e.start / total) * 100, width: ((Math.min(total, e.end) - e.start) / total) * 100, color: blockColorFor(i) }))
  const score = { total, bars }
  scores.set(preset, score)
  return score
}

/** A sequence as a tiny piece of sheet music: one line per track, to scale. */
export default function SequenceScore({ preset, className }: { preset: Sequence; className?: string }) {
  const { total, bars } = scoreFor(preset)
  return (
    <span className={cn("well relative flex flex-col justify-center gap-[3px] overflow-hidden rounded-md p-1.5", className)} aria-hidden>
      {bars.map((bar, i) => (
        <span key={i} className="relative h-[5px]">
          <span className="absolute h-full rounded-full" style={{ left: `${bar.left}%`, width: `${bar.width}%`, background: bar.color }} />
        </span>
      ))}
      <span
        className="score-sweep absolute inset-y-0 left-0 right-0 border-r-2 border-ring"
        style={{ "--sweep": `${Math.min(total, 4)}s` } as CSSProperties}
      />
    </span>
  )
}
