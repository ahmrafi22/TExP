"use client"

import { useEffect } from "react"
import { Layers, Wand2 } from "lucide-react"
import { useTimelineUiStore, useTimelineProjectStore } from "@/store/use-timeline-store"
import { useChromeStore, type TimelinePanel } from "@/store/use-chrome-store"
import TimelinePreview from "@/components/timeline-preview"
import TimelineInspector from "@/components/timeline-inspector"
import TimelinePresetsPanel from "@/components/timeline-presets-panel"
import TimelineTracks from "@/components/timeline-workspace"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import RailButton, { Rail } from "@/components/rail-button"
import { blocksCanvasShortcut } from "@/lib/keyboard"
import { removeTrack } from "@/lib/timeline-undo"

/**
 * Timeline workspace. Same three columns as Text mode: a labelled rail with its
 * panels, the artboard over its transport, and the inspector.
 */
export default function TimelineCreator() {
  const setSelectedItem = useTimelineUiStore((s) => s.setSelectedItem)
  const panel = useChromeStore((s) => s.timelinePanel)
  const setPanel = useChromeStore((s) => s.setTimelinePanel)

  // Delete removes / Ctrl+D duplicates the selected item (guard: not typing in an input)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (blocksCanvasShortcut(e.target)) return
      if ((e.key === "Delete" || e.key === "Backspace") && !e.metaKey && !e.ctrlKey) {
        const sel = useTimelineUiStore.getState().selectedItemId
        if (sel) removeTrack(sel)
      } else if ((e.metaKey || e.ctrlKey) && (e.key === "d" || e.key === "D")) {
        e.preventDefault()
        const sel = useTimelineUiStore.getState().selectedItemId
        if (sel) {
          const newId = useTimelineProjectStore.getState().duplicateItem(sel)
          if (newId) setSelectedItem(newId)
        }
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [setSelectedItem])

  return (
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <aside aria-label="Panels" className="hidden w-[352px] shrink-0 border-r border-border bg-card lg:flex">
        <Tabs value={panel} onValueChange={(v) => setPanel(v as TimelinePanel)} className="flex min-h-0 w-full flex-1 flex-row">
          <Rail>
            <RailButton value="tracks" label="Tracks"><Layers /></RailButton>
            <RailButton value="presets" label="Presets"><Wand2 /></RailButton>
          </Rail>
          <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
            <TabsContent value="tracks" className="m-0 h-full flex-col overflow-hidden data-[state=active]:flex">
              <TimelineTracks />
            </TabsContent>
            <TabsContent value="presets" className="m-0 h-full flex-col overflow-hidden data-[state=active]:flex">
              <TimelinePresetsPanel />
            </TabsContent>
          </div>
        </Tabs>
      </aside>

      <main className="min-h-0 min-w-0 flex-1">
        <TimelinePreview />
      </main>

      <aside aria-label="Inspector" className="hidden w-[340px] shrink-0 border-l border-border bg-card lg:block">
        <TimelineInspector />
      </aside>
    </div>
  )
}
