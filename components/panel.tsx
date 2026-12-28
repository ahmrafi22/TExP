"use client"

import { useState, type ReactNode } from "react"
import { ChevronDown, RotateCcw, type LucideIcon } from "lucide-react"
import { IconButton } from "@/components/tip"
import { cn } from "@/lib/utils"

/** Title bar for every side panel. */
export function PanelHeader({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-border pl-4 pr-2.5">
      <h2 className="flex min-w-0 items-center gap-2 text-[13px] font-semibold text-foreground">
        <span className="truncate">{title}</span>
        {count !== undefined && <span className="font-mono text-[11px] font-normal text-muted-foreground tnum">{count}</span>}
      </h2>
      {children && <div className="flex shrink-0 items-center gap-0.5">{children}</div>}
    </div>
  )
}

interface SectionProps {
  title: string
  /** How many values differ from their defaults; also reveals the reset action. */
  changed?: number
  onReset?: () => void
  defaultOpen?: boolean
  /** Control that replaces the fold, e.g. an on/off switch. */
  action?: ReactNode
  children?: ReactNode
}

/** Inspector group. Folds away, and says at a glance whether anything in it was touched. */
export function Section({ title, changed = 0, onReset, defaultOpen = true, action, children }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen || changed > 0)
  const heading = (
    <>
      {title}
      {changed > 0 && <span className="led" data-on="true" title={`${changed} changed`} />}
    </>
  )
  return (
    <section className="border-b border-border px-4 last:border-b-0">
      <div className="flex h-11 items-center justify-between">
        {action ? (
          <h3 className="flex items-center gap-2 text-xs font-semibold text-foreground">{heading}</h3>
        ) : (
          <h3 className="min-w-0 flex-1">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="flex h-11 w-full cursor-pointer items-center gap-2 text-left text-xs font-semibold text-foreground"
            >
              <ChevronDown className={cn("h-3.5 w-3.5 text-muted-foreground transition-transform duration-150", !open && "-rotate-90")} />
              {heading}
            </button>
          </h3>
        )}
        {changed > 0 && onReset && (
          <IconButton label={`Reset ${title.toLowerCase()}`} side="left" className="h-7 w-7" onClick={onReset}>
            <RotateCcw className="h-3.5! w-3.5!" />
          </IconButton>
        )}
        {action}
      </div>
      {(action ? !!children : open) && <div className="flex flex-col gap-1.5 pb-4 animate-fade-in">{children}</div>}
    </section>
  )
}

/** One line saying what goes here, and the action that fills it. */
export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <span className="well flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground">
        <Icon className="h-5 w-5" />
      </span>
      <p className="text-[13px] text-muted-foreground">{title}</p>
      {children && <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  )
}
