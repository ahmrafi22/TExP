"use client"

import { Plus } from "lucide-react"
import TimelineAddDialog from "@/components/timeline-add-dialog"
import TimelineSettingsPanel from "@/components/timeline-settings-panel"
import TimelineTrackList from "@/components/timeline-track-list"
import { Button } from "@/components/ui/button"

/** Track list with its add button and playback settings — same on desktop and in the mobile drawer. */
export default function TimelineTracks() {
  return (
    <TimelineTrackList
      action={
        <TimelineAddDialog
          trigger={<Button variant="outline" size="sm" className="mr-1 h-7 gap-1 px-2.5 text-xs"><Plus className="h-3.5! w-3.5!" /> Add</Button>}
        />
      }
      footer={<TimelineSettingsPanel />}
    />
  )
}
