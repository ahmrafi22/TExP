"use client"

import { useState, type ReactNode } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import TimelineItemEditor from "@/components/timeline-item-editor"
import { resolvePreset } from "@/lib/defaults"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { useLibraryStore } from "@/store/use-library-store"
import {
  defaultAnimationConfig,
  defaultPreviewText,
  defaultSplitTextConfig,
} from "@/store/use-playground-store"
import type { TimelineItem } from "@/types/timeline"
import MotionButton from "@/components/motion-preview"
import { cn } from "@/lib/utils"

function draftItem(): TimelineItem {
  return {
    id: "draft",
    label: "New track",
    text: defaultPreviewText,
    animation: JSON.parse(JSON.stringify(defaultAnimationConfig)),
    splitTextConfig: JSON.parse(JSON.stringify(defaultSplitTextConfig)),
    duration: 1,
    position: { type: "afterPrevious", offset: 0 },
    order: 0,
  }
}

interface TimelineAddDialogProps {
  /** Optional replacement trigger (e.g. the sidebar icon rail). Defaults to an "Add a track" button. */
  trigger?: ReactNode
}

export default function TimelineAddDialog({ trigger }: TimelineAddDialogProps) {
  const [open, setOpen] = useState(false)
  const [item, setItem] = useState<TimelineItem>(draftItem)
  const [presetId, setPresetId] = useState<string | null>(null)
  const effects = useLibraryStore((s) => s.effects)
  const presets = [...effects, ...ANIMATION_PRESETS.slice(0, 12)]

  const project = useTimelineProjectStore((s) => s.project)
  const addItem = useTimelineProjectStore((s) => s.addItem)
  const setSelectedItem = useTimelineUiStore((s) => s.setSelectedItem)

  const handleOpenChange = (o: boolean) => {
    setOpen(o)
    if (!o) return
    setItem(draftItem())
    setPresetId(null)
  }

  const applyPreset = (id: string) => {
    const preset = presets.find((p) => p.id === id)
    if (!preset) return
    setPresetId(id)
    setItem((prev) => ({
      ...prev,
      label: preset.name,
      duration: preset.animationConfig.duration ?? prev.duration,
      ease: undefined,
      ...(({ animationConfig, splitTextConfig }) => ({ animation: animationConfig, splitTextConfig }))(
        resolvePreset(preset, prev.animation.customStyles),
      ),
    }))
  }

  const handleAdd = () => {
    if (!item.text.trim()) return
    const id = addItem({
      label: item.label || item.text.slice(0, 24),
      text: item.text,
      animation: item.animation,
      splitTextConfig: item.splitTextConfig,
      duration: item.duration,
      position: item.position,
      ease: item.ease,
    })
    setSelectedItem(id)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button size="sm" className="h-8 gap-1.5 text-xs"><Plus /> Add a track</Button>
        )}
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="flex max-h-[min(780px,88dvh)] w-[calc(100%-24px)] max-w-md flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="flex h-14 shrink-0 flex-row items-center space-y-0 border-b border-border px-4 text-left">
          <DialogTitle>Add a track</DialogTitle>
        </DialogHeader>

        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto">
          <div className="border-b border-border p-4">
            <h3 className="mb-2 text-xs font-semibold text-foreground">Start from a preset</h3>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
              {presets.map((preset) => (
                <MotionButton
                  key={preset.id}
                  text={preset.name}
                  config={preset.animationConfig}
                  split={preset.splitTextConfig}
                  aria-pressed={presetId === preset.id}
                  onClick={() => applyPreset(preset.id)}
                  className={cn("key min-h-10 rounded-md px-1.5 py-1", presetId === preset.id && "outline-2 -outline-offset-2 outline-ring")}
                  textClassName="max-w-full whitespace-normal text-[11px] font-medium leading-tight text-foreground [overflow-wrap:anywhere]"
                />
              ))}
            </div>
          </div>
          <TimelineItemEditor item={item} labels={project.labels} onChange={(patch) => setItem((prev) => ({ ...prev, ...patch }))} />
        </div>

        <div className="flex h-14 shrink-0 items-center justify-end gap-2 border-t border-border px-4">
          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => setOpen(false)}>Cancel</Button>
          <Button size="sm" className="h-8 text-xs" onClick={handleAdd} disabled={!item.text.trim()}>Add track</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
