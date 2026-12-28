"use client"

import { Section } from "@/components/panel"
import Segmented from "@/components/segmented"
import { SelectField, SliderField, ToggleField } from "@/components/dial-controls"
import { Switch } from "@/components/ui/switch"
import { usePlaygroundStore } from "@/store/use-playground-store"
import type { SplitTextConfig } from "@/types/animation"

const SPLIT_TYPES = [
  { value: "chars", label: "Letters" },
  { value: "words", label: "Words" },
  { value: "lines", label: "Lines" },
] as const

const MASK_LABELS = { chars: "Mask each letter", words: "Mask each word", lines: "Mask each line" }

const ORIGINS = [
  { value: "start", label: "First to last" },
  { value: "end", label: "Last to first" },
  { value: "center", label: "Centre outward" },
  { value: "edges", label: "Edges inward" },
  { value: "random", label: "Random" },
]

interface SplitTextControlsProps {
  /** Optional external binding — when omitted, reads/writes the playground store. */
  config?: SplitTextConfig
  setSplitTextConfig?: (config: SplitTextConfig) => void
}

export default function SplitTextControls({ config: propConfig, setSplitTextConfig: propSetter }: SplitTextControlsProps = {}) {
  const storeConfig = usePlaygroundStore((s) => s.splitTextConfig)
  const storeSetter = usePlaygroundStore((s) => s.setSplitTextConfig)
  const config = propConfig ?? storeConfig
  const setConfig = propSetter ?? storeSetter
  const patch = (next: Partial<SplitTextConfig>) => setConfig({ ...config, ...next })

  return (
    <Section title="Split text" action={<Switch aria-label="Split text" checked={config.enabled} onCheckedChange={(enabled) => patch({ enabled })} />}>
      {config.enabled && (
        <>
          <Segmented label="Split into" value={config.type} options={SPLIT_TYPES} onChange={(type) => patch({ type })} size="sm" />
          <SliderField label="Stagger" value={config.stagger} min={0} max={1} step={0.01} onChange={(stagger) => patch({ stagger })} suffix="s" />
          <SelectField
            label="Order"
            value={config.staggerFrom}
            options={ORIGINS}
            onChange={(v) => patch({ staggerFrom: v as SplitTextConfig["staggerFrom"] })}
          />
          <ToggleField label={MASK_LABELS[config.type]} checked={config.mask} onChange={(mask) => patch({ mask })} />
          {config.type !== "lines" && (
            <SliderField label="Spread" value={config.spread} min={-3} max={3} step={0.05} onChange={(spread) => patch({ spread: Math.abs(spread) < 0.03 ? 0 : spread })} suffix="em" />
          )}
        </>
      )}
    </Section>
  )
}
