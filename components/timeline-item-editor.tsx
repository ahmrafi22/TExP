"use client"

import { Crosshair, Paintbrush, Sparkles } from "lucide-react"
import type { TimelineAlign, TimelineItem, TimelineProject, TimelinePosition } from "@/types/timeline"
import AnimationControls from "@/components/animation-controls"
import SplitTextControls from "@/components/split-text-controls"
import CustomCssControls from "@/components/custom-css-controls"
import MotionButton from "@/components/motion-preview"
import { SliderField, SelectField, TextField } from "@/components/dial-controls"
import { Section } from "@/components/panel"
import Segmented from "@/components/segmented"
import { IconButton } from "@/components/tip"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { defaultAnimationConfig } from "@/store/use-playground-store"
import { useTimelineUiStore } from "@/store/use-timeline-store"
import type { AnimationConfig } from "@/types/animation"

/** One-click entrance effects — applied as a "from" state on the selected item.
 *  Duration stays under the sequencer's control; only the visual recipe changes. */
const QUICK_FX: { label: string; patch: Partial<AnimationConfig> }[] = [
  { label: "Fade", patch: { tweenType: "from", opacity: 0, ease: "power2.out" } },
  { label: "Rise", patch: { tweenType: "from", y: 60, opacity: 0, ease: "power3.out" } },
  { label: "Drop", patch: { tweenType: "from", y: -80, opacity: 0, ease: "bounce.out" } },
  { label: "Slide L", patch: { tweenType: "from", x: -120, opacity: 0, ease: "expo.out" } },
  { label: "Slide R", patch: { tweenType: "from", x: 120, opacity: 0, ease: "expo.out" } },
  { label: "Pop", patch: { tweenType: "from", scale: 0, opacity: 0, ease: "back.out" } },
  { label: "Flip X", patch: { tweenType: "from", rotationX: -90, opacity: 0, ease: "power3.out" } },
  { label: "Flip Y", patch: { tweenType: "from", rotationY: -90, opacity: 0, ease: "power3.out" } },
  { label: "Blur In", patch: { tweenType: "from", scale: 1.15, opacity: 0, filter: { type: "blur", value: 14 }, ease: "expo.out" } },
  { label: "Whip", patch: { tweenType: "from", x: -100, skewX: 45, opacity: 0, ease: "expo.out" } },
  { label: "Tilt", patch: { tweenType: "from", skewY: -16, y: 24, opacity: 0, ease: "back.out" } },
]

const POSITION_OPTIONS = [
  { value: "start", label: "At the beginning" },
  { value: "afterPrevious", label: "After the previous track" },
  { value: "withPrevious", label: "With the previous track" },
  { value: "atTime", label: "At a set time" },
  { value: "label", label: "At a label" },
]

const ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Centre" },
  { value: "right", label: "Right" },
] as const

/** Where the text's chosen edge already is, so changing alignment doesn't move it. */
function edgeOnArtboard(id: string, align: TimelineAlign): number | null {
  const slot = document.querySelector(`[data-track-slot="${CSS.escape(id)}"]`)
  const artboard = slot?.parentElement?.getBoundingClientRect()
  if (!slot || !artboard?.width) return null
  const text = slot.getBoundingClientRect()
  const edge = align === "left" ? text.left : align === "right" ? text.right : (text.left + text.right) / 2
  return Math.round(((edge - artboard.left) / artboard.width - 0.5) * 1000) / 10
}

export interface TimelineItemEditorProps {
  item: TimelineItem
  labels: TimelineProject["labels"]
  onChange: (patch: Partial<TimelineItem>) => void
}

/**
 * A fully controlled editor for a single TimelineItem: what it says, when it
 * starts and where it sits, then the SAME Motion / Style editors as Text mode.
 */
export default function TimelineItemEditor({ item, labels, onChange }: TimelineItemEditorProps) {
  // While the item is dragged on the canvas its position streams through the UI
  // store, so these readouts follow in real time (the project gets the final value).
  const liveItemPos = useTimelineUiStore((s) => s.liveItemPos)
  const isLiveDrag = liveItemPos?.id === item.id
  const pos = isLiveDrag ? { xp: liveItemPos!.xp, yp: liveItemPos!.yp } : (item.pos ?? { xp: 0, yp: 0 })
  const setPos = (patch: Partial<{ xp: number; yp: number }>) => onChange({ pos: { xp: pos.xp, yp: pos.yp, ...patch } })

  // The sequencer keeps its own duration and ease per track. Folding them into
  // the config means the Motion tab edits the values that actually play.
  const effective: AnimationConfig = { ...item.animation, duration: item.duration, ease: item.ease ?? item.animation.ease }
  const handleAnimation = (config: AnimationConfig) =>
    onChange({ animation: config, duration: config.duration, ease: undefined })
  // An entrance replaces the last one instead of piling on top of it
  const applyQuickFx = (patch: Partial<AnimationConfig>) =>
    handleAnimation({ ...structuredClone({ ...defaultAnimationConfig, ...patch }), duration: effective.duration, customStyles: effective.customStyles })

  const positionType = item.position.type
  const hasOffset = positionType !== "start" && positionType !== "atTime" && positionType !== "label"
  const atTimeValue = positionType === "atTime" ? item.position.time : 0
  const labelValue = positionType === "label" ? item.position.label : ""
  const labelOffset = positionType === "label" ? item.position.offset ?? 0 : 0
  const offsetValue = hasOffset ? (item.position as { offset: number }).offset : 0

  const setPosition = (type: TimelinePosition["type"]) => {
    switch (type) {
      case "start":
        onChange({ position: { type: "start" } })
        break
      case "afterPrevious":
        onChange({ position: { type: "afterPrevious", offset: offsetValue } })
        break
      case "withPrevious":
        onChange({ position: { type: "withPrevious", offset: offsetValue } })
        break
      case "atTime":
        onChange({ position: { type: "atTime", time: atTimeValue } })
        break
      case "label":
        onChange({ position: { type: "label", label: labelValue || (labels[0]?.name ?? ""), offset: labelOffset } })
        break
    }
  }

  return (
    <>
      <Section title="Text">
        <TextField label="Text" value={item.text} onChange={(text) => onChange({ text })} placeholder="Type something" />
        <TextField label="Track name" value={item.label} onChange={(label) => onChange({ label })} />
      </Section>

      <Section title="Start">
        <SelectField label="Starts" value={positionType} options={POSITION_OPTIONS} onChange={(v) => setPosition(v as TimelinePosition["type"])} />
        {positionType === "atTime" && (
          <SliderField label="Time" value={atTimeValue} min={0} max={30} step={0.1} onChange={(n) => onChange({ position: { type: "atTime", time: n } })} suffix="s" />
        )}
        {positionType === "label" && (
          <>
            <SelectField label="Label" value={labelValue} options={labels.map((l) => ({ value: l.name, label: l.name }))} onChange={(v) => onChange({ position: { type: "label", label: v, offset: labelOffset } })} />
            <SliderField label="Shift" value={labelOffset} min={-5} max={5} step={0.1} onChange={(n) => onChange({ position: { type: "label", label: labelValue, offset: n } })} suffix="s" />
          </>
        )}
        {hasOffset && (
          <SliderField
            label={positionType === "withPrevious" ? "Shift" : "Gap"}
            value={offsetValue}
            min={-5}
            max={5}
            step={0.1}
            onChange={(n) => onChange({ position: { ...item.position, offset: n } as TimelinePosition })}
            suffix="s"
          />
        )}
      </Section>

      <Section
        title="Placement"
        action={
          <IconButton label="Centre on the artboard" side="left" className="h-7 w-7" disabled={pos.xp === 0 && pos.yp === 0} onClick={() => onChange({ pos: { xp: 0, yp: 0 } })}>
            <Crosshair className="h-3.5! w-3.5!" />
          </IconButton>
        }
      >
        <Segmented
          label="Aligned to its"
          size="sm"
          value={item.align ?? "center"}
          options={ALIGN_OPTIONS}
          onChange={(align) => onChange({ align, pos: { ...pos, xp: edgeOnArtboard(item.id, align) ?? pos.xp } })}
        />
        <SliderField label="Across" value={pos.xp} min={-48} max={48} step={1} onChange={(n) => setPos({ xp: n })} suffix="%" />
        <SliderField label="Down" value={pos.yp} min={-48} max={48} step={1} onChange={(n) => setPos({ yp: n })} suffix="%" />
      </Section>

      <Section title="Quick entrances">
        <div className="grid grid-cols-4 gap-1.5">
          {QUICK_FX.map((fx) => (
            <MotionButton key={fx.label} text={fx.label} config={fx.patch} onClick={() => applyQuickFx(fx.patch)} className="key h-9 rounded-md" textClassName="text-[11px] font-medium text-foreground" />
          ))}
        </div>
      </Section>

      <Tabs defaultValue="motion">
        <TabsList className="mx-3 mt-3">
          <TabsTrigger value="motion"><Sparkles /> Motion</TabsTrigger>
          <TabsTrigger value="style"><Paintbrush /> Style</TabsTrigger>
        </TabsList>
        <TabsContent value="motion" className="mt-1">
          <AnimationControls config={effective} onChange={handleAnimation} hideDelay />
          <SplitTextControls config={item.splitTextConfig} setSplitTextConfig={(splitTextConfig) => onChange({ splitTextConfig })} />
        </TabsContent>
        <TabsContent value="style" className="mt-1">
          <CustomCssControls config={item.animation} onChange={(animation) => onChange({ animation })} />
        </TabsContent>
      </Tabs>
    </>
  )
}
