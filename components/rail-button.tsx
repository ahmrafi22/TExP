"use client"

import type { ReactNode } from "react"
import { TabsList, TabsTrigger } from "@/components/ui/tabs"

/** Labelled icon rail: every panel says its name, no guessing from icons. */
export function Rail({ children, ...props }: { children: ReactNode; id?: string }) {
  return (
    <div className="flex w-[68px] shrink-0 flex-col items-center border-r border-border bg-background py-2" {...props}>
      <TabsList className="flex h-auto w-full flex-col gap-1 rounded-none bg-transparent! p-0 px-1.5 shadow-none!">{children}</TabsList>
    </div>
  )
}

export default function RailButton({ value, label, children }: { value: string; label: string; children: ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="h-[52px] w-full flex-col gap-1 px-0 text-[11px] data-[state=active]:[&_svg]:text-ring [&_svg]:size-4.5!"
    >
      {children}
      {label}
    </TabsTrigger>
  )
}
