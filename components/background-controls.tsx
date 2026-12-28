"use client"

import type { BackgroundConfig } from "@/types/animation"
import { defaultBackgroundConfig, usePlaygroundStore } from "@/store/use-playground-store"
import { useShallow } from "zustand/react/shallow"
import { DialScope, SelectField, ColorField } from "@/components/dial-controls"
import { Section } from "@/components/panel"
import Segmented from "@/components/segmented"
import { ImageControl } from "dialkit"

const backgroundStyles = [
  { value: "auto", label: "Theme" },
  { value: "solid", label: "Color" },
  { value: "gradient", label: "Gradient" },
  { value: "image", label: "Image" },
] as const

type BackgroundStyle = (typeof backgroundStyles)[number]["value"]

const gradientTypes = [
  { value: "linear", label: "Linear" },
  { value: "radial", label: "Radial" },
] as const

const linearDirections = [
  { value: "to right", label: "To Right →" },
  { value: "to left", label: "To Left ←" },
  { value: "to bottom", label: "To Bottom ↓" },
  { value: "to top", label: "To Top ↑" },
  { value: "to bottom right", label: "To Bottom Right ↘" },
  { value: "to bottom left", label: "To Bottom Left ↙" },
  { value: "to top right", label: "To Top Right ↗" },
  { value: "to top left", label: "To Top Left ↖" },
  { value: "45deg", label: "45° Angle" },
  { value: "90deg", label: "90° Angle" },
  { value: "135deg", label: "135° Angle" },
  { value: "180deg", label: "180° Angle" },
]

const radialDirections = [
  { value: "circle", label: "Circle Center" },
  { value: "ellipse", label: "Ellipse Shape" },
  { value: "circle at center", label: "Circular (Absolute Center)" },
  { value: "circle at top", label: "Circular (Top Origin)" },
  { value: "circle at bottom", label: "Circular (Bottom Origin)" },
  { value: "circle at left", label: "Circular (Left Origin)" },
  { value: "circle at right", label: "Circular (Right Origin)" },
]

export default function BackgroundControls() {
  const { config, onChange } = usePlaygroundStore(
    useShallow((s) => ({
      config: s.backgroundConfig,
      onChange: s.setBackgroundConfig,
    })),
  )

  // "Theme" is stored as a solid whose colour is "auto"
  const style: BackgroundStyle = config.type === "solid" && config.color === "auto" ? "auto" : config.type
  const handleStyleChange = (next: BackgroundStyle) => {
    if (next === "auto") onChange({ ...config, type: "solid", color: "auto" })
    else if (next === "solid") onChange({ ...config, type: "solid", color: config.color === "auto" ? "#1d2433" : config.color })
    else onChange({ ...config, type: next })
  }

  const handleColorChange = (color: string) => {
    onChange({ ...config, color })
  }

  const handleGradientChange = (gradient: Partial<BackgroundConfig["gradient"]>) => {
    const newGradient = { ...config.gradient, ...gradient }
    if (gradient.type && gradient.type !== config.gradient.type) {
      newGradient.direction = gradient.type === "radial" ? "circle" : "to right"
    }
    onChange({ ...config, gradient: newGradient })
  }

  return (
    <Section title="Background" changed={style === "auto" ? 0 : 1} onReset={() => onChange(structuredClone(defaultBackgroundConfig))}>
      <Segmented label="Background" size="sm" value={style} options={backgroundStyles} onChange={handleStyleChange} />

      {style === "solid" && <ColorField label="Color" value={config.color} onChange={handleColorChange} />}

      {style === "gradient" && (
        <>
          <div
            className="h-10 rounded-md shadow-[inset_0_0_0_1px_var(--border)]"
            style={{ background: `${config.gradient.type}-gradient(${config.gradient.direction}, ${config.gradient.colors.join(", ")})` }}
            role="img"
            aria-label="Gradient preview"
          />
          <Segmented label="Gradient type" size="sm" value={config.gradient.type} options={gradientTypes} onChange={(type) => handleGradientChange({ type })} />
          <ColorField label="Start" value={config.gradient.colors[0]} onChange={(v) => handleGradientChange({ colors: [v, config.gradient.colors[1]] })} />
          <ColorField label="End" value={config.gradient.colors[1]} onChange={(v) => handleGradientChange({ colors: [config.gradient.colors[0], v] })} />
          <SelectField
            label="Direction"
            value={config.gradient.direction}
            options={config.gradient.type === "linear" ? linearDirections : radialDirections}
            onChange={(direction) => handleGradientChange({ direction })}
          />
        </>
      )}

      {style === "image" && (
        <DialScope>
          <ImageControl label="Image" value={config.image ?? ""} onChange={(v) => onChange({ ...config, image: v || null })} />
        </DialScope>
      )}
    </Section>
  )
}
