"use client"

import { Slider } from "dialkit"
import type { AnimationConfig } from "@/types/animation"
import { defaultAnimationConfig, usePlaygroundStore } from "@/store/use-playground-store"
import { DialScope, SliderField, SelectField, ToggleField, TransitionField } from "@/components/dial-controls"
import { Section } from "@/components/panel"
import Segmented from "@/components/segmented"
import { easeToCurve } from "@/lib/ease-presets"

const EASES = [
  "none",
  ...["power1", "power2", "power3", "power4", "back", "elastic", "bounce", "circ", "expo", "sine"].flatMap((family) =>
    ["out", "in", "inOut"].map((direction) => `${family}.${direction}`),
  ),
]
const EASE_OPTIONS = [...EASES.map((e) => ({ value: e, label: e })), { value: "custom", label: "Custom curve" }]

const TWEENS = [
  { value: "from", label: "From" },
  { value: "to", label: "To" },
  { value: "fromTo", label: "From → To" },
] as const

const FILTERS = [
  { value: "blur", label: "Blur", unit: "px", max: 50, step: 0.5 },
  { value: "brightness", label: "Brightness", unit: "%", max: 300, step: 1 },
  { value: "contrast", label: "Contrast", unit: "%", max: 300, step: 1 },
  { value: "saturate", label: "Saturate", unit: "%", max: 300, step: 1 },
]

const PIVOTS = [
  { value: "50% 50%", label: "Centre" },
  { value: "50% 0%", label: "Top" },
  { value: "50% 100%", label: "Bottom" },
  { value: "0% 50%", label: "Left" },
  { value: "100% 50%", label: "Right" },
  { value: "0% 0%", label: "Top left" },
  { value: "100% 0%", label: "Top right" },
  { value: "0% 100%", label: "Bottom left" },
  { value: "100% 100%", label: "Bottom right" },
]

const UNITS = [
  { value: "px", label: "px" },
  { value: "%", label: "%" },
] as const

/** The animatable values, shared by the config itself and its fromValues. */
type Pose = Partial<Pick<AnimationConfig, "x" | "y" | "scale" | "rotation" | "rotationX" | "rotationY" | "skewX" | "skewY" | "opacity" | "filter">>
type PoseKey = keyof Pose

const MOVE_KEYS: PoseKey[] = ["x", "y", "scale", "rotation"]
const TILT_KEYS: PoseKey[] = ["rotationX", "rotationY", "skewX", "skewY"]
const LOOK_KEYS: PoseKey[] = ["opacity", "filter"]

const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)
const pick = <T extends object>(source: T, keys: (keyof T)[]) => Object.fromEntries(keys.map((k) => [k, source[k]])) as Partial<T>
const isPercent = (v: number | string | undefined) => typeof v === "string" && v.includes("%")
const poseValue = (pose: Pose, key: PoseKey) => pose[key] ?? defaultAnimationConfig[key]
const changedIn = (pose: Pose, keys: PoseKey[]) => keys.filter((k) => differs(poseValue(pose, k), defaultAnimationConfig[k])).length

function OffsetField({ label, value, onChange }: { label: string; value: number | string; onChange: (v: number | string) => void }) {
  const percent = isPercent(value)
  const limit = percent ? 200 : 500
  const n = typeof value === "string" ? parseFloat(value) || 0 : value
  const safe = Math.min(limit, Math.max(-limit, n))
  return (
    <DialScope className="flex items-center gap-1.5">
      <div className="min-w-0 flex-1">
        <Slider label={label} value={safe} min={-limit} max={limit} step={percent ? 0.5 : 1} onChange={(v) => onChange(percent ? `${v}%` : v)} unit={percent ? "%" : "px"} />
      </div>
      <Segmented
        label={`${label} unit`}
        size="sm"
        value={percent ? "%" : "px"}
        options={UNITS}
        onChange={(unit) => onChange(unit === "%" ? `${Math.max(-200, Math.min(200, n))}%` : n)}
        className="w-[72px] shrink-0"
      />
    </DialScope>
  )
}

function PoseFields({ pose, keys, onChange }: { pose: Pose; keys: PoseKey[]; onChange: (patch: Pose) => void }) {
  const number = (key: PoseKey) => poseValue(pose, key) as number
  const filter = pose.filter ?? defaultAnimationConfig.filter
  const filterSpec = FILTERS.find((f) => f.value === filter.type) ?? FILTERS[0]
  const field = (key: PoseKey) => {
    switch (key) {
      case "x":
      case "y":
        return <OffsetField key={key} label={key.toUpperCase()} value={poseValue(pose, key) as number | string} onChange={(v) => onChange({ [key]: v })} />
      case "scale":
        return <SliderField key={key} label="Scale" value={number(key)} min={0} max={5} step={0.05} onChange={(v) => onChange({ scale: v })} suffix="×" />
      case "opacity":
        return <SliderField key={key} label="Opacity" value={number(key)} min={0} max={1} step={0.01} onChange={(v) => onChange({ opacity: v })} />
      case "filter":
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <SelectField label="Filter" value={filter.type} options={FILTERS} onChange={(type) => onChange({ filter: { type: type as AnimationConfig["filter"]["type"], value: filter.value } })} />
            <SliderField label="Amount" value={filter.value} min={0} max={filterSpec.max} step={filterSpec.step} onChange={(value) => onChange({ filter: { type: filter.type, value } })} suffix={filterSpec.unit} />
          </div>
        )
      default: {
        const skew = key === "skewX" || key === "skewY"
        const label = { rotation: "Rotate", rotationX: "Rotate X", rotationY: "Rotate Y", skewX: "Skew X", skewY: "Skew Y" }[key]
        return <SliderField key={key} label={label} value={number(key)} min={skew ? -90 : -360} max={skew ? 90 : 360} step={1} onChange={(v) => onChange({ [key]: v })} suffix="°" />
      }
    }
  }
  return <>{keys.map(field)}</>
}

interface AnimationControlsProps {
  /** Optional external binding — when omitted, reads/writes the playground store. */
  config?: AnimationConfig
  onChange?: (config: AnimationConfig) => void
  /** Hides Delay, for the sequencer: there, a track's start decides when it plays. */
  hideDelay?: boolean
}

export default function AnimationControls({ config: propConfig, onChange: propOnChange, hideDelay }: AnimationControlsProps = {}) {
  const storeConfig = usePlaygroundStore((s) => s.animationConfig)
  const storeOnChange = usePlaygroundStore((s) => s.setAnimationConfig)
  const config = propConfig ?? storeConfig
  const onChange = propOnChange ?? storeOnChange

  const patch = (next: Partial<AnimationConfig>) => onChange({ ...config, ...next })
  const patchFrom = (next: Pose) => patch({ fromValues: { ...config.fromValues, ...next } })
  const reset = (keys: (keyof AnimationConfig)[]) => () => patch(pick(defaultAnimationConfig, keys))
  const count = (keys: (keyof AnimationConfig)[]) => keys.filter((k) => differs(config[k], defaultAnimationConfig[k])).length
  const allPose = [...MOVE_KEYS, ...TILT_KEYS, ...LOOK_KEYS]
  const timing: (keyof AnimationConfig)[] = hideDelay ? ["duration"] : ["duration", "delay"]

  return (
    <>
      <Section title="Timing" changed={count(timing)} onReset={reset(timing)}>
        <Segmented label="Tween direction" size="sm" value={config.tweenType} options={TWEENS} onChange={(tweenType) => patch({ tweenType })} />
        <SliderField label="Duration" value={config.duration} min={0.1} max={10} step={0.1} onChange={(duration) => patch({ duration })} suffix="s" />
        {!hideDelay && <SliderField label="Delay" value={config.delay} min={0} max={5} step={0.1} onChange={(delay) => patch({ delay })} suffix="s" />}
      </Section>

      {/* The curve always mirrors the chosen ease; dragging it makes a custom one */}
      <Section title="Easing" changed={count(["ease"])} onReset={reset(["ease", "customEase"])}>
        <SelectField label="Ease" value={config.ease} options={EASE_OPTIONS} onChange={(ease) => patch({ ease })} />
        <TransitionField
          label="Curve"
          spec={easeToCurve(config.ease, config.customEase, config.duration).spec}
          duration={config.duration}
          onSpecChange={(customEase) => patch({ ease: "custom", customEase })}
          panelId="texp-animation"
          path="customEase"
        />
      </Section>

      {config.tweenType === "fromTo" ? (
        <>
          <Section title="From" changed={changedIn(config.fromValues ?? {}, allPose)} onReset={() => patch({ fromValues: defaultAnimationConfig.fromValues })}>
            <PoseFields pose={config.fromValues ?? {}} keys={allPose} onChange={patchFrom} />
          </Section>
          <Section title="To" changed={count(allPose)} onReset={reset(allPose)}>
            <PoseFields pose={config} keys={allPose} onChange={patch} />
          </Section>
        </>
      ) : (
        <>
          <Section title="Move" changed={count(MOVE_KEYS)} onReset={reset(MOVE_KEYS)}>
            <PoseFields pose={config} keys={MOVE_KEYS} onChange={patch} />
          </Section>
          <Section title="Look" changed={count(LOOK_KEYS)} onReset={reset(LOOK_KEYS)}>
            <PoseFields pose={config} keys={LOOK_KEYS} onChange={patch} />
          </Section>
          <Section title="Tilt and skew" defaultOpen={false} changed={count(TILT_KEYS)} onReset={reset(TILT_KEYS)}>
            <PoseFields pose={config} keys={TILT_KEYS} onChange={patch} />
          </Section>
        </>
      )}

      <Section title="Pivot and depth" defaultOpen={false} changed={count(["transformOrigin", "perspective"])} onReset={reset(["transformOrigin", "perspective"])}>
        <SelectField label="Turns around" value={config.transformOrigin} options={PIVOTS} onChange={(transformOrigin) => patch({ transformOrigin })} />
        {/* A viewing distance: small numbers sit close and exaggerate, 0 has no depth at all */}
        <SliderField label="3D depth" value={config.perspective} min={0} max={2000} step={50} onChange={(perspective) => patch({ perspective })} suffix="px" />
      </Section>

      <Section title="Loop" defaultOpen={false} changed={count(["repeat", "yoyo"])} onReset={reset(["repeat", "yoyo"])}>
        <RepeatFields repeat={config.repeat} yoyo={config.yoyo} onChange={patch} />
      </Section>
    </>
  )
}

const LOOP_MODES = [
  { value: "once", label: "Once" },
  { value: "times", label: "Repeat" },
  { value: "forever", label: "Forever" },
] as const

/** Repeat without the "-1 means forever" secret handshake. */
export function RepeatFields({ repeat, yoyo, onChange }: { repeat: number; yoyo: boolean; onChange: (patch: { repeat?: number; yoyo?: boolean }) => void }) {
  const mode = repeat < 0 ? "forever" : repeat === 0 ? "once" : "times"
  return (
    <>
      <Segmented label="Loop" size="sm" value={mode} options={LOOP_MODES} onChange={(m) => onChange({ repeat: m === "forever" ? -1 : m === "once" ? 0 : Math.max(1, repeat) })} />
      {mode === "times" && <SliderField label="Extra plays" value={repeat} min={1} max={20} step={1} onChange={(n) => onChange({ repeat: Math.round(n) })} />}
      {mode !== "once" && <ToggleField label="Alternate direction" checked={yoyo} onChange={(c) => onChange({ yoyo: c })} />}
    </>
  )
}
