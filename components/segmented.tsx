"use client"

import { useId, type ReactNode } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: readonly SegmentedOption<T>[]
  onChange: (value: T) => void
  size?: "sm" | "md"
  className?: string
}

/** The one "pick exactly one" control: a key that slides along a well. */
export default function Segmented<T extends string>({ label, value, options, onChange, size = "md", className }: SegmentedProps<T>) {
  const id = useId()
  return (
    <div role="group" aria-label={label} className={cn("well grid auto-cols-fr grid-flow-col gap-0.5 rounded-lg p-1", className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "relative isolate flex min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-150",
              size === "sm" ? "h-6 px-1 text-[11px]" : "h-8 px-3 text-xs",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId={id}
                className="key absolute inset-0 -z-10 rounded-md"
                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              />
            )}
            {option.icon}
            <span className="truncate">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
