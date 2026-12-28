"use client"

import { useMemo } from "react"
import { MousePointerClick, X } from "lucide-react"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import TimelineItemEditor from "@/components/timeline-item-editor"
import { EmptyState, PanelHeader } from "@/components/panel"
import { IconButton } from "@/components/tip"
import { Button } from "@/components/ui/button"

export default function TimelineInspector() {
  const project = useTimelineProjectStore((s) => s.project)
  const updateItem = useTimelineProjectStore((s) => s.updateItem)
  const selectedItemId = useTimelineUiStore((s) => s.selectedItemId)
  const setSelectedItem = useTimelineUiStore((s) => s.setSelectedItem)

  const item = useMemo(() => project.items.find((i) => i.id === selectedItemId) ?? null, [project.items, selectedItemId])
  const first = project.items[0]

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title={item ? item.label : "Inspector"}>
        {item && <IconButton label="Deselect" onClick={() => setSelectedItem(null)}><X className="h-4 w-4" /></IconButton>}
      </PanelHeader>
      {item ? (
        <div className="custom-scrollbar flex-1 overflow-y-auto pb-6">
          <TimelineItemEditor key={item.id} item={item} labels={project.labels} onChange={(patch) => updateItem(item.id, patch)} />
        </div>
      ) : (
        <EmptyState icon={MousePointerClick} title="Pick a track to edit it">
          {first && <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setSelectedItem(first.id)}>Select “{first.label}”</Button>}
        </EmptyState>
      )}
    </div>
  )
}
