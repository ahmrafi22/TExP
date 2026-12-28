"use client"

import type { RefObject } from "react"
import { RotateCcw, SkipBack, Trash2, Undo2 } from "lucide-react"
import { toast } from "sonner"
import type { PreviewCanvasRef } from "@/components/preview-canvas"
import { PlayKey, Scrubber, TimeReadout } from "@/components/transport"
import { IconButton, Tip } from "@/components/tip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useChromeStore } from "@/store/use-chrome-store"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { usePlayheadStore } from "@/store/use-playhead-store"
import { itemCycleDuration, itemFullDuration } from "@/utils/timeline-builder"
import { cn } from "@/lib/utils"

interface TextTransportProps {
  canvasRef: RefObject<PreviewCanvasRef | null>
  onToggle: () => void
  onResetMotion: () => void
  onResetAll: () => void
}

export default function TextTransport({ canvasRef, onToggle, onResetMotion, onResetAll }: TextTransportProps) {
  const text = usePlaygroundStore((s) => s.text)
  const animation = usePlaygroundStore((s) => s.animationConfig)
  const splitTextConfig = usePlaygroundStore((s) => s.splitTextConfig)
  const isAnimating = usePlaygroundStore((s) => s.isAnimating)
  const time = usePlayheadStore((s) => s.time)
  const autoReplay = useChromeStore((s) => s.autoReplay)
  const setAutoReplay = useChromeStore((s) => s.setAutoReplay)

  const clip = { text, animation, splitTextConfig, duration: animation.duration }
  const total = itemFullDuration(clip) + animation.delay
  // An endless loop has no end to scrub to, so its scrubber covers one cycle.
  const range = Number.isFinite(total) ? total : itemCycleDuration(clip)

  return (
    <div
      id="tour-transport"
      className="float-plane absolute bottom-4 left-1/2 z-20 flex w-[min(620px,calc(100%-24px))] -translate-x-1/2 items-center gap-2 rounded-full py-2 pl-2 pr-2.5 sm:gap-3"
    >
      <PlayKey playing={isAnimating} onClick={onToggle} disabled={!text} />
      <IconButton label="Play from the start" side="top" className="rounded-full" disabled={!text} onClick={() => canvasRef.current?.replay()}>
        <SkipBack className="h-4 w-4" />
      </IconButton>
      <Scrubber time={time} total={range} disabled={!text} onScrub={(t) => canvasRef.current?.scrub(t)} />
      <span className="hidden sm:block">
        <TimeReadout time={time} total={total} />
      </span>
      <Tip label="Replay each time you change a setting" side="top">
        <button
          type="button"
          aria-pressed={autoReplay}
          onClick={() => setAutoReplay(!autoReplay)}
          className={cn(
            "flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 text-xs font-medium transition-colors hover:bg-foreground/8",
            autoReplay ? "text-foreground" : "text-muted-foreground",
          )}
        >
          <span className="led" data-on={autoReplay} />
          Auto
        </button>
      </Tip>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Reset" title="Reset" className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground data-[state=open]:bg-foreground/8">
            <RotateCcw className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="end" sideOffset={12}>
          <DropdownMenuItem onSelect={onResetMotion}>
            <Undo2 className="h-4 w-4" /> Reset motion
          </DropdownMenuItem>
          <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onResetAll}>
            <Trash2 className="h-4 w-4" /> Reset everything
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** Resets land instantly; the toast is the way back. */
export function toastWithUndo(message: string, undo: () => void) {
  toast(message, { action: { label: "Undo", onClick: undo } })
}
