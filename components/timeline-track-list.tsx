"use client"

import { useMemo, useState, type ReactNode } from "react"
import { Copy, ListVideo, Trash2 } from "lucide-react"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import { computeLayout, blockColorFor } from "@/utils/timeline-builder"
import { removeTrack } from "@/lib/timeline-undo"
import { EmptyState, PanelHeader } from "@/components/panel"
import { IconButton } from "@/components/tip"
import { cn } from "@/lib/utils"

export default function TimelineTrackList({ action, footer }: { action?: ReactNode; footer?: ReactNode }) {
  const project = useTimelineProjectStore((s) => s.project)
  const reorderItems = useTimelineProjectStore((s) => s.reorderItems)
  const duplicateItem = useTimelineProjectStore((s) => s.duplicateItem)

  const selectedItemId = useTimelineUiStore((s) => s.selectedItemId)
  const setSelectedItem = useTimelineUiStore((s) => s.setSelectedItem)

  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)

  const items = project.items
  const ordered = useMemo(() => [...items].sort((a, b) => a.order - b.order), [items])

  // Resolved absolute start/end times for display
  const boundsById = useMemo(() => {
    const layout = computeLayout(project)
    const map: Record<string, { start: number; end: number }> = {}
    for (const e of layout.entries) map[e.item.id] = { start: e.start, end: Number.isFinite(e.end) ? e.end : e.start + e.item.duration }
    return map
  }, [project])

  const handleDrop = (toIndex: number) => {
    if (dragIndex !== null && dragIndex !== toIndex) {
      reorderItems(dragIndex, toIndex)
    }
    setDragIndex(null)
    setOverIndex(null)
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <PanelHeader title="Tracks" count={items.length}>{action}</PanelHeader>

      <div className="custom-scrollbar flex-1 overflow-y-auto">
        {ordered.length === 0 ? (
          <div className="h-44"><EmptyState icon={ListVideo} title="No tracks yet" /></div>
        ) : (
          <div className="flex flex-col gap-1.5 p-3" role="list" aria-label="Animation tracks">
            {ordered.map((item, index) => {
              const isSelected = selectedItemId === item.id
              const isDragging = dragIndex === index
              const isOver = overIndex === index && dragIndex !== null && dragIndex !== index
              const bounds = boundsById[item.id] ?? { start: 0, end: item.duration }
              const hue = blockColorFor(index)

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={() => setDragIndex(index)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setOverIndex(index)
                  }}
                  onDragLeave={() => setOverIndex((o) => (o === index ? null : o))}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={() => {
                    setDragIndex(null)
                    setOverIndex(null)
                  }}
                  onClick={() => setSelectedItem(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      setSelectedItem(item.id)
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`Select ${item.label}`}
                  className={cn(
                    "key group relative flex h-12 cursor-pointer select-none items-center gap-2.5 rounded-lg pl-3 pr-2 transition-colors hover:bg-key-hover",
                    isDragging && "opacity-40",
                    isOver && "before:absolute before:inset-x-1 before:-top-[5px] before:h-0.5 before:rounded-full before:bg-ring",
                    isSelected && "outline-2 -outline-offset-2 outline-ring",
                  )}
                >
                  {/* Same hue as the track's clip on the timeline */}
                  <span className="h-6 w-1.5 shrink-0 rounded-full" style={{ background: hue }} aria-hidden />

                  <div className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-foreground">{item.label}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">{item.text || "Empty text"}</span>
                  </div>

                  {/* Timing at rest, actions on hover or focus */}
                  <div className="relative flex shrink-0 items-center justify-end">
                    <span className="font-mono text-[11px] text-muted-foreground tnum group-focus-within:opacity-0 group-hover:opacity-0">
                      {bounds.start.toFixed(1)}–{bounds.end.toFixed(1)}s
                    </span>
                    <div className="absolute right-0 flex items-center opacity-0 group-focus-within:opacity-100 group-hover:opacity-100">
                      <IconButton
                        label="Duplicate"
                        keys="Ctrl D"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation()
                          const newId = duplicateItem(item.id)
                          if (newId) setSelectedItem(newId)
                        }}
                      >
                        <Copy className="h-3.5! w-3.5!" />
                      </IconButton>
                      <IconButton
                        label="Delete"
                        keys="Del"
                        className="h-7 w-7 hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeTrack(item.id)
                        }}
                      >
                        <Trash2 className="h-3.5! w-3.5!" />
                      </IconButton>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {footer && <div className="border-t border-border">{footer}</div>}
      </div>
    </div>
  )
}
