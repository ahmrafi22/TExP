"use client"

import { useState, type ReactNode } from "react"
import dynamic from "next/dynamic"
import { Clapperboard, Code2, Upload } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import Segmented from "@/components/segmented"
import { Button } from "@/components/ui/button"

const VideoPanel = dynamic(() => import("@/components/video-panel"), { ssr: false })

const VIEWS = [
  { value: "code", label: "Code", icon: <Code2 className="h-3.5 w-3.5 shrink-0" /> },
  { value: "video", label: "Video", icon: <Clapperboard className="h-3.5 w-3.5 shrink-0" /> },
] as const

export interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** The export window, shared by both modes. The mode supplies its own code view. */
export default function ExportDialog({ open, onOpenChange, children }: ExportDialogProps & { children: ReactNode }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["value"]>("code")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary" size="sm" className="h-8 gap-1.5 px-3 text-xs">
          <Upload /> Export
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className="flex h-[min(780px,90dvh)] w-[calc(100%-24px)] max-w-4xl flex-col p-5">
        <DialogHeader className="flex-row items-center gap-4 space-y-0 pr-10 text-left">
          <DialogTitle>Export</DialogTitle>
          <Segmented label="Export as" value={view} options={VIEWS} onChange={setView} className="w-52" />
        </DialogHeader>
        {view === "code" ? children : <VideoPanel />}
      </DialogContent>
    </Dialog>
  )
}
