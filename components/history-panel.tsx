"use client"

import { useEffect, useRef, useState } from "react"
import { Redo2, Trash2, Undo2 } from "lucide-react"
import { PanelHeader } from "@/components/panel"
import { IconButton } from "@/components/tip"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { cn } from "@/lib/utils"

export default function HistoryPanel() {
  const history = usePlaygroundStore((s) => s.history)
  const historyIndex = usePlaygroundStore((s) => s.historyIndex)
  const undo = usePlaygroundStore((s) => s.undo)
  const redo = usePlaygroundStore((s) => s.redo)
  const jumpToHistory = usePlaygroundStore((s) => s.jumpToHistory)
  const clearHistory = usePlaygroundStore((s) => s.clearHistory)

  // Times are formatted in the visitor's locale, so only after mount
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const rowRefs = useRef<(HTMLButtonElement | null)[]>([])
  useEffect(() => {
    rowRefs.current[historyIndex]?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [historyIndex, history.length])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="History" count={Math.max(0, history.length - 1)}>
        <IconButton label="Undo" keys="Ctrl Z" onClick={undo} disabled={historyIndex === 0}><Undo2 className="h-4 w-4" /></IconButton>
        <IconButton label="Redo" keys="Ctrl Y" onClick={redo} disabled={historyIndex >= history.length - 1}><Redo2 className="h-4 w-4" /></IconButton>
        <IconButton label="Clear history" onClick={clearHistory} disabled={history.length < 2}><Trash2 className="h-4 w-4" /></IconButton>
      </PanelHeader>

      <ul className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2">
        {history.map((entry, index) => {
          const isCurrent = index === historyIndex
          return (
            <li key={entry.id}>
              <button
                ref={(el) => { rowRefs.current[index] = el }}
                onClick={() => jumpToHistory(index)}
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-left",
                  isCurrent ? "key" : "hover:bg-foreground/6",
                  index > historyIndex && "opacity-55",
                )}
              >
                <span className="led" data-on={isCurrent} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium text-foreground">{entry.label}</span>
                  {entry.detail && <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground tnum">{entry.detail}</span>}
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted-foreground tnum">
                  {mounted ? new Date(entry.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
