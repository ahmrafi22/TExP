"use client"

import { useState, type ReactNode, type RefObject } from "react"
import { ANIMATION_PRESETS, PRESET_CATEGORIES } from "@/lib/presets"
import { cn } from "@/lib/utils"
import { useChromeStore } from "@/store/use-chrome-store"
import { useLibraryStore } from "@/store/use-library-store"
import { usePlaygroundStore } from "@/store/use-playground-store"
import type { PreviewCanvasRef } from "@/components/preview-canvas"
import { MyPresetMenu, NoPresetsYet } from "@/components/my-presets"
import MotionButton from "@/components/motion-preview"
import Segmented from "@/components/segmented"
import type { Preset } from "@/types/animation"
import type { MyEffect } from "@/types/library"

const CATEGORIES = [{ value: "all", label: "All" }, { value: "mine", label: "Mine" }, ...PRESET_CATEGORIES.map((c) => ({ value: c.id as string, label: c.label as string }))]

export default function PresetSelector({ canvasRef }: { canvasRef: RefObject<PreviewCanvasRef | null> }) {
  const category = useChromeStore((s) => s.presetCategory.effects)
  const setCategory = useChromeStore((s) => s.setPresetCategory)
  const effects = useLibraryStore((s) => s.effects)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const activePresetId = usePlaygroundStore((s) => s.activePresetId)
  const applyPreset = usePlaygroundStore((s) => s.applyPreset)

  const mine = category === "all" || category === "mine" ? effects : []
  const builtIn = category === "all" ? ANIMATION_PRESETS : ANIMATION_PRESETS.filter((p) => p.category === category)

  const describedId = hoveredId ?? activePresetId
  const own = effects.find((e) => e.id === describedId)
  const description = own
    ? `Saved ${new Date(own.savedAt).toLocaleDateString([], { month: "short", day: "numeric" })}. ${own.animationConfig.customStyles ? "Motion and type style." : "Motion only."}`
    : ANIMATION_PRESETS.find((p) => p.id === describedId)?.description

  const tile = (preset: Preset | MyEffect, className?: string, textClassName?: string) => {
    const active = activePresetId === preset.id
    return (
      <MotionButton
        key={preset.id}
        text={preset.name}
        config={preset.animationConfig}
        split={preset.splitTextConfig}
        aria-pressed={active}
        aria-describedby="preset-description"
        onClick={() => {
          applyPreset(preset.id)
          canvasRef.current?.replay()
        }}
        onPointerEnter={() => setHoveredId(preset.id)}
        onPointerLeave={() => setHoveredId(null)}
        onFocus={() => setHoveredId(preset.id)}
        onBlur={() => setHoveredId(null)}
        className={cn("key relative flex h-16 items-center justify-center rounded-lg px-2", active && "outline-2 -outline-offset-2 outline-ring", className)}
        textClassName={cn("text-[13px] font-semibold text-foreground", textClassName)}
      />
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-3 pt-3">
        <Segmented label="Preset category" size="sm" value={category} options={CATEGORIES} onChange={(c) => setCategory("effects", c)} className="grid-flow-row grid-cols-4" />
      </div>

      <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-3">
        {category === "mine" && mine.length === 0 && <NoPresetsYet kind="effects" />}
        {mine.length > 0 && (
          <PresetGroup title={category === "all" ? "Mine" : undefined}>
            {mine.map((effect) => (
              <div key={effect.id} className="group relative">
                {/* Names people type can be long, so they wrap instead of being cut off */}
                {tile(effect, "w-full px-3", "max-w-full whitespace-normal text-center leading-tight [overflow-wrap:anywhere]")}
                <MyPresetMenu kind="effects" id={effect.id} name={effect.name} />
              </div>
            ))}
          </PresetGroup>
        )}
        {builtIn.length > 0 && <PresetGroup title={mine.length > 0 ? "Built in" : undefined}>{builtIn.map((preset) => tile(preset))}</PresetGroup>}
      </div>

      <p id="preset-description" aria-live="off" className="flex h-10 shrink-0 items-center border-t border-border px-4 text-xs text-muted-foreground">
        <span className="truncate">{description ?? "Hover to preview, click to apply"}</span>
      </p>
    </div>
  )
}

function PresetGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mb-4 last:mb-0">
      {title && <h3 className="mb-2 px-1 text-xs font-semibold text-foreground">{title}</h3>}
      <div className="grid grid-cols-2 gap-2">{children}</div>
    </section>
  )
}
