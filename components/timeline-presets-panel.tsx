"use client"

import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import {
  TIMELINE_PRESETS,
  TIMELINE_PRESET_CATEGORY_LABELS,
  TIMELINE_PRESET_CATEGORY_ORDER,
} from "@/lib/timeline-presets"
import { withTimelineUndo } from "@/lib/timeline-undo"
import { useChromeStore } from "@/store/use-chrome-store"
import { useLibraryStore } from "@/store/use-library-store"
import type { MySequence } from "@/types/library"
import type { TimelinePreset } from "@/types/timeline"
import { MyPresetMenu, NoPresetsYet, SavePresetButton } from "@/components/my-presets"
import { PanelHeader } from "@/components/panel"
import Segmented from "@/components/segmented"
import SequenceScore, { projectOf, scoreFor } from "@/components/sequence-score"
import { cn } from "@/lib/utils"

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "mine", label: "Mine" },
  ...TIMELINE_PRESET_CATEGORY_ORDER.map((c) => ({ value: c as string, label: TIMELINE_PRESET_CATEGORY_LABELS[c] })),
]

export function applySequencePreset(preset: TimelinePreset | MySequence) {
  const ui = useTimelineUiStore.getState()
  withTimelineUndo(`${preset.name} replaced your sequence`, () => {
    ui.setSelectedItem(null)
    ui.setIsPlaying(false)
    useTimelineProjectStore.getState().loadProject(projectOf(preset))
  })
  // Play immediately once the preview rebuilds, like clicking a text preset.
  ui.requestAutoplay()
}

export default function TimelinePresetsPanel() {
  const category = useChromeStore((s) => s.presetCategory.sequences)
  const setCategory = useChromeStore((s) => s.setPresetCategory)
  const sequences = useLibraryStore((s) => s.sequences)
  // The project's id says which preset it came from, so undo clears the mark too
  const projectId = useTimelineProjectStore((s) => s.project.id)
  const mine = category === "all" || category === "mine" ? sequences : []
  const builtIn = category === "all" ? TIMELINE_PRESETS : TIMELINE_PRESETS.filter((p) => p.category === category)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PanelHeader title="Presets"><SavePresetButton kind="sequences" /></PanelHeader>
      <div className="shrink-0 px-3 pt-3">
        <Segmented label="Sequence category" size="sm" value={category} options={CATEGORIES} onChange={(c) => setCategory("sequences", c)} className="grid-flow-row grid-cols-3" />
      </div>
      <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {category === "mine" && mine.length === 0 && <NoPresetsYet kind="sequences" />}
        {mine.length > 0 && category === "all" && <GroupTitle>Mine</GroupTitle>}
        {mine.map((sequence) => (
          <div key={sequence.id} className="group relative shrink-0">
            <SequenceCard preset={sequence} active={projectId === sequence.id} className="w-full" titleClassName="pr-6" />
            <MyPresetMenu kind="sequences" id={sequence.id} name={sequence.name} />
          </div>
        ))}
        {mine.length > 0 && builtIn.length > 0 && <GroupTitle className="mt-2">Built in</GroupTitle>}
        {builtIn.map((preset) => (
          <SequenceCard key={preset.id} preset={preset} active={projectId === `tl-project-${preset.id}`} title={preset.description} />
        ))}
      </div>
    </div>
  )
}

function GroupTitle({ children, className }: { children: string; className?: string }) {
  return <h3 className={cn("shrink-0 px-1 text-xs font-semibold text-foreground", className)}>{children}</h3>
}

interface SequenceCardProps {
  preset: TimelinePreset | MySequence
  active: boolean
  title?: string
  className?: string
  titleClassName?: string
}

function SequenceCard({ preset, active, title, className, titleClassName }: SequenceCardProps) {
  return (
    <button
      type="button"
      onClick={() => applySequencePreset(preset)}
      aria-pressed={active}
      title={title}
      className={cn("key shrink-0 cursor-pointer rounded-lg p-2.5 text-left", active && "outline-2 -outline-offset-2 outline-ring", className)}
    >
      <span className={cn("flex items-baseline justify-between gap-2", titleClassName)}>
        <span className="truncate text-[13px] font-semibold text-foreground">{preset.name}</span>
        <span className="shrink-0 font-mono text-[11px] text-muted-foreground tnum">{scoreFor(preset).total.toFixed(1)}s</span>
      </span>
      <SequenceScore preset={preset} className="mt-2" />
    </button>
  )
}
