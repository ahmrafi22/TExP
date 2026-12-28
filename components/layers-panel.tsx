"use client"

import type { CSSProperties, ReactNode } from "react"
import { ChevronRight, Image as ImageIcon, Scissors, Sparkles, Type, type LucideIcon } from "lucide-react"
import { PanelHeader } from "@/components/panel"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useChromeStore, type InspectorTab } from "@/store/use-chrome-store"
import type { AnimationConfig, BackgroundConfig } from "@/types/animation"

const SPLIT_LABELS = { chars: "By letter", words: "By word", lines: "By line" }
const TWEEN_LABELS: Record<string, string> = { to: "To", from: "From", fromTo: "From → To" }

function changedValues(config: AnimationConfig): [string, string][] {
  const unit = (v: number | string, u: string) => (typeof v === "string" ? v : `${v}${u}`)
  const all: [string, string, boolean][] = [
    ["X", unit(config.x, "px"), config.x !== 0],
    ["Y", unit(config.y, "px"), config.y !== 0],
    ["Scale", `${config.scale}`, config.scale !== 1],
    ["Rotate", `${config.rotation}°`, config.rotation !== 0],
    ["Rotate X", `${config.rotationX}°`, config.rotationX !== 0],
    ["Rotate Y", `${config.rotationY}°`, config.rotationY !== 0],
    ["Skew X", `${config.skewX}°`, config.skewX !== 0],
    ["Skew Y", `${config.skewY}°`, config.skewY !== 0],
    ["Opacity", `${config.opacity}`, config.opacity !== 1],
    ["Depth", `${config.perspective}px`, config.perspective > 0],
    [config.filter.type, `${config.filter.value}${config.filter.type === "blur" ? "px" : "%"}`, config.filter.value > 0],
  ]
  return all.filter(([, , changed]) => changed).map(([label, value]) => [label, value])
}

function backgroundSummary(bg: BackgroundConfig): { label: string; swatch: CSSProperties } {
  if (bg.type === "gradient") {
    const { type, direction, colors } = bg.gradient
    return { label: type === "radial" ? "Radial gradient" : "Linear gradient", swatch: { background: `${type}-gradient(${direction}, ${colors.join(", ")})` } }
  }
  if (bg.type === "image") {
    return { label: bg.image ? "Image" : "No image yet", swatch: bg.image ? { backgroundImage: `url("${bg.image}")`, backgroundSize: "cover" } : {} }
  }
  return bg.color === "auto" ? { label: "Follows theme", swatch: { background: "var(--canvas-bg)" } } : { label: bg.color, swatch: { background: bg.color } }
}

/** What's on the artboard, back to front. Each row opens the controls that own it. */
export default function LayersPanel() {
  const text = usePlaygroundStore((s) => s.text)
  const split = usePlaygroundStore((s) => s.splitTextConfig)
  const config = usePlaygroundStore((s) => s.animationConfig)
  const background = usePlaygroundStore((s) => s.backgroundConfig)
  const isAnimating = usePlaygroundStore((s) => s.isAnimating)

  const pieces = split.type === "chars" ? Array.from(text.replace(/\s/g, "")) : text.split(/\s+/).filter(Boolean)
  const values = changedValues(config)
  const ease = config.ease === "custom" ? (config.customEase?.type === "spring" ? "Spring" : "Custom curve") : config.ease
  const bg = backgroundSummary(background)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <PanelHeader title="Layers">
        {isAnimating && <span className="flex items-center gap-2 pr-2 text-xs text-foreground"><span className="led" data-on="true" /> Playing</span>}
      </PanelHeader>
      <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        <LayerRow icon={Type} title="Text" value={`${config.customStyles.fontSize.toUpperCase()} ${config.customStyles.fontWeight}`} tab="style">
          <span className="line-clamp-3 break-words text-[13px] font-semibold text-foreground">{text || "Empty"}</span>
        </LayerRow>

        <LayerRow icon={Sparkles} title="Motion" value={TWEEN_LABELS[config.tweenType]} tab="motion">
          <span className="block font-mono text-[11px] text-muted-foreground tnum">
            {config.duration}s · {ease}
            {config.repeat !== 0 && ` · ${config.repeat < 0 ? "∞" : `×${config.repeat + 1}`}`}
          </span>
          {values.length > 0 && (
            <span className="mt-2 flex flex-wrap gap-1">
              {values.map(([label, value]) => <Chip key={label}><span className="capitalize text-muted-foreground">{label}</span> {value}</Chip>)}
            </span>
          )}
        </LayerRow>

        <LayerRow icon={Scissors} title="Split" value={split.enabled ? `${SPLIT_LABELS[split.type]}${split.mask ? ", masked" : ""}` : "Off"} tab="motion">
          {split.enabled && split.type !== "lines" && (
            <span className="flex max-h-24 flex-wrap gap-1 overflow-hidden">
              {pieces.slice(0, 40).map((piece, i) => <Chip key={i}>{piece}</Chip>)}
              {pieces.length > 40 && <Chip>+{pieces.length - 40}</Chip>}
            </span>
          )}
        </LayerRow>

        <LayerRow icon={ImageIcon} title="Background" value={bg.label} tab="style" swatch={bg.swatch} />
      </div>
    </div>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="well rounded px-1.5 py-0.5 font-mono text-[11px] text-foreground tnum">{children}</span>
}

function LayerRow({ icon: Icon, title, value, tab, swatch, children }: { icon: LucideIcon; title: string; value: string; tab: InspectorTab; swatch?: CSSProperties; children?: ReactNode }) {
  const setInspectorTab = useChromeStore((s) => s.setInspectorTab)
  return (
    <button type="button" onClick={() => setInspectorTab(tab)} className="key group w-full cursor-pointer rounded-lg px-3 text-left">
      <span className="flex h-10 items-center gap-2 text-xs">
        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <span className="font-medium text-foreground">{title}</span>
        <span className="ml-auto flex min-w-0 items-center gap-2 text-muted-foreground">
          {swatch && <span className="h-4 w-4 shrink-0 rounded shadow-[inset_0_0_0_1px_var(--border)]" style={swatch} aria-hidden />}
          <span className="truncate">{value}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50 transition-transform duration-150 group-hover:translate-x-0.5" />
        </span>
      </span>
      {children && <span className="block pb-3 empty:hidden">{children}</span>}
    </button>
  )
}
