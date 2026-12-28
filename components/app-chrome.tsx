"use client"

import { useEffect, type ReactNode } from "react"
import { MotionConfig } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useChromeStore } from "@/store/use-chrome-store"

export default function AppChrome({ children }: { children: ReactNode }) {
  const loadPreferences = useChromeStore((s) => s.loadPreferences)
  useEffect(() => loadPreferences(), [loadPreferences])

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={350} skipDelayDuration={200}>
        {children}
        <Toaster position="bottom-left" style={{ fontFamily: "inherit" }} />
      </TooltipProvider>
    </MotionConfig>
  )
}
