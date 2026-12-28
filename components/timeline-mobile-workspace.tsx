"use client"

import { Layers, SlidersHorizontal, Wand2 } from "lucide-react"
import TimelineInspector from "@/components/timeline-inspector"
import TimelinePresetsPanel from "@/components/timeline-presets-panel"
import TimelineTracks from "@/components/timeline-workspace"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function TimelineMobileWorkspace() {
  const panel = "mt-3 min-h-0 flex-1 flex-col overflow-hidden border-t border-border data-[state=active]:flex"
  return (
    <Tabs defaultValue="tracks" className="flex min-h-0 flex-1 flex-col">
      <TabsList className="mx-4 mt-3">
        <TabsTrigger value="tracks"><Layers /> Tracks</TabsTrigger>
        <TabsTrigger value="presets"><Wand2 /> Presets</TabsTrigger>
        <TabsTrigger value="inspector"><SlidersHorizontal /> Inspector</TabsTrigger>
      </TabsList>
      <TabsContent value="tracks" className={panel}><TimelineTracks /></TabsContent>
      <TabsContent value="presets" className={panel}><TimelinePresetsPanel /></TabsContent>
      <TabsContent value="inspector" className={panel}><TimelineInspector /></TabsContent>
    </Tabs>
  )
}
