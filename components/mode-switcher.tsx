"use client"

import { Type, ListVideo } from "lucide-react"
import Segmented from "@/components/segmented"
import { usePlaygroundStore } from "@/store/use-playground-store"

const MODES = [
  { value: "text", label: "Text", icon: <Type className="h-3.5 w-3.5 shrink-0" /> },
  { value: "timeline", label: "Timeline", icon: <ListVideo className="h-3.5 w-3.5 shrink-0" /> },
] as const

export default function ModeSwitcher({ className }: { className?: string }) {
  const activeMode = usePlaygroundStore((s) => s.activeMode)
  const setActiveMode = usePlaygroundStore((s) => s.setActiveMode)
  return <Segmented label="Workspace mode" value={activeMode} options={MODES} onChange={setActiveMode} className={className} />
}
