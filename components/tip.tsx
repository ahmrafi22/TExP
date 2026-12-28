"use client"

import type { ReactNode } from "react"
import { Button, type ButtonProps } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd className={cn("key inline-flex h-5 min-w-5 items-center justify-center rounded px-1.5 font-mono text-[10px] text-muted-foreground", className)}>
      {children}
    </kbd>
  )
}

interface TipProps {
  label: ReactNode
  /** Shortcut shown beside the label, e.g. "Space". */
  keys?: string
  side?: "top" | "right" | "bottom" | "left"
  children: ReactNode
}

export function Tip({ label, keys, side = "bottom", children }: TipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} sideOffset={8} className="flex items-center gap-2">
        {label}
        {keys && <Kbd>{keys}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

/** Icon-only action: always named for screen readers, always explained on hover. */
export function IconButton({ label, keys, side, className, children, ...props }: Omit<ButtonProps, "aria-label"> & { label: string } & Pick<TipProps, "keys" | "side">) {
  return (
    <Tip label={label} keys={keys} side={side}>
      <Button variant="ghost" size="icon" aria-label={label} className={cn("h-8 w-8 text-muted-foreground hover:text-foreground", className)} {...props}>
        {children}
      </Button>
    </Tip>
  )
}
