"use client"

import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { googleFonts, getFontCategories } from "@/lib/fonts"
import { defaultAnimationConfig, usePlaygroundStore } from "@/store/use-playground-store"
import { SelectField, ColorField, TextField, ToggleField, isColorLike } from "@/components/dial-controls"
import { Section } from "@/components/panel"
import Segmented from "@/components/segmented"
import type { AnimationConfig } from "@/types/animation"

type StyleKey = keyof AnimationConfig["customStyles"]

const TYPE_KEYS: StyleKey[] = ["fontFamily", "fontSize", "fontWeight", "letterSpacing", "lineHeight", "textTransform", "textDecoration"]
const COLOR_KEYS: StyleKey[] = ["color", "background"]
const CLIP_KEYS: StyleKey[] = ["overflowHidden", "containerOverflow"]

/** A readable starting colour for whichever theme is showing. */
const inkForTheme = () => (document.documentElement.classList.contains("dark") ? "#f4f4f5" : "#18181b")

interface CustomCssControlsProps {
  /** Optional external binding — when omitted, reads/writes the playground store. */
  config?: AnimationConfig
  onChange?: (config: AnimationConfig) => void
}

export default function CustomCssControls({ config: propConfig, onChange: propOnChange }: CustomCssControlsProps = {}) {
  const storeConfig = usePlaygroundStore((s) => s.animationConfig)
  const storeOnChange = usePlaygroundStore((s) => s.setAnimationConfig)
  const config = propConfig ?? storeConfig
  const onChange = propOnChange ?? storeOnChange

  const handleStyleChange = (key: string, value: any) => {
    onChange({
      ...config,
      customStyles: {
        ...config.customStyles,
        [key]: value,
      },
    })
  }

  const defaults = defaultAnimationConfig.customStyles
  const count = (keys: StyleKey[]) => keys.filter((k) => config.customStyles[k] !== defaults[k]).length
  const reset = (keys: StyleKey[]) => () =>
    onChange({ ...config, customStyles: { ...config.customStyles, ...Object.fromEntries(keys.map((k) => [k, defaults[k]])) } })

  return (
    <>
      <Section title="Type" changed={count(TYPE_KEYS)} onReset={reset(TYPE_KEYS)}>
        {/* Grouped, with every font drawn in itself: DialKit's flat select can't express it. */}
        <Select
          value={config.customStyles.fontFamily}
          onValueChange={(value) => handleStyleChange("fontFamily", value)}
        >
          <SelectTrigger aria-label="Font" className="well h-8 border-0 pl-3 pr-2.5 text-xs font-medium text-muted-foreground hover:text-foreground [&>span]:ml-auto [&>svg]:ml-2 [&>svg]:h-4 [&>svg]:w-4">
            <b className="mr-3 font-medium text-muted-foreground">Font</b>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-[300px]">
            <SelectGroup>
              <SelectLabel className="text-[11px] font-medium text-muted-foreground">Generic</SelectLabel>
              <SelectItem value="inherit">Default</SelectItem>
              <SelectItem value="serif">System serif</SelectItem>
              <SelectItem value="sans">System sans</SelectItem>
              <SelectItem value="mono">System mono</SelectItem>
            </SelectGroup>
            {getFontCategories().map((category) => (
              <SelectGroup key={category}>
                <SelectLabel className="pt-2 text-[11px] font-medium text-muted-foreground">{category}</SelectLabel>
                {googleFonts
                  .filter((f) => f.category === category)
                  .map((font) => (
                    <SelectItem key={font.key} value={font.key} style={{ fontFamily: `var(--font-${font.key})` }}>
                      {font.name}
                    </SelectItem>
                  ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        <SelectField
          label="Size"
          value={config.customStyles.fontSize}
          options={[
            { value: "xs", label: "XS (12px)" },
            { value: "sm", label: "SM (14px)" },
            { value: "base", label: "Base (16px)" },
            { value: "lg", label: "LG (18px)" },
            { value: "xl", label: "XL (20px)" },
            { value: "2xl", label: "2XL (24px)" },
            { value: "3xl", label: "3XL (30px)" },
            { value: "4xl", label: "4XL (36px)" },
            { value: "5xl", label: "5XL (48px)" },
            { value: "6xl", label: "6XL (60px)" },
            { value: "7xl", label: "7XL (72px)" },
            { value: "8xl", label: "8XL (96px)" },
            { value: "9xl", label: "9XL (128px)" },
          ]}
          onChange={(value) => handleStyleChange("fontSize", value)}
        />
        <SelectField
          label="Weight"
          value={config.customStyles.fontWeight}
          options={[
            { value: "thin", label: "Thin (100)" },
            { value: "extralight", label: "Extra Light (200)" },
            { value: "light", label: "Light (300)" },
            { value: "normal", label: "Normal (400)" },
            { value: "medium", label: "Medium (500)" },
            { value: "semibold", label: "Semibold (600)" },
            { value: "bold", label: "Bold (700)" },
            { value: "extrabold", label: "Extra Bold (800)" },
            { value: "black", label: "Black (900)" },
          ]}
          onChange={(value) => handleStyleChange("fontWeight", value)}
        />
        <SelectField
          label="Tracking"
          value={config.customStyles.letterSpacing}
          options={[
            { value: "tighter", label: "Tighter" },
            { value: "tight", label: "Tight" },
            { value: "normal", label: "Normal" },
            { value: "wide", label: "Wide" },
            { value: "wider", label: "Wider" },
            { value: "widest", label: "Widest" },
          ]}
          onChange={(value) => handleStyleChange("letterSpacing", value)}
        />
        <SelectField
          label="Leading"
          value={config.customStyles.lineHeight}
          options={[
            { value: "none", label: "None (1)" },
            { value: "tight", label: "Tight (1.25)" },
            { value: "snug", label: "Snug (1.375)" },
            { value: "normal", label: "Normal (1.5)" },
            { value: "relaxed", label: "Relaxed (1.625)" },
            { value: "loose", label: "Loose (2)" },
          ]}
          onChange={(value) => handleStyleChange("lineHeight", value)}
        />
        <SelectField
          label="Case"
          value={config.customStyles.textTransform}
          options={[
            { value: "none", label: "None" },
            { value: "uppercase", label: "UPPERCASE" },
            { value: "lowercase", label: "lowercase" },
            { value: "capitalize", label: "Capitalize" },
          ]}
          onChange={(value) => handleStyleChange("textTransform", value)}
        />
        <SelectField
          label="Decoration"
          value={config.customStyles.textDecoration}
          options={[
            { value: "none", label: "None" },
            { value: "underline", label: "Underline" },
            { value: "line-through", label: "Line Through" },
            { value: "overline", label: "Overline" },
          ]}
          onChange={(value) => handleStyleChange("textDecoration", value)}
        />
      </Section>

      <Section title="Color" changed={count(COLOR_KEYS)} onReset={reset(COLOR_KEYS)}>
        <ColorChoice label="Text" none={{ value: "inherit", label: "Theme" }} value={config.customStyles.color} onChange={(v) => handleStyleChange("color", v)} />
        <ColorChoice label="Behind text" none={{ value: "transparent", label: "None" }} value={config.customStyles.background} onChange={(v) => handleStyleChange("background", v)} />
      </Section>

      <Section title="Clipping" defaultOpen={false} changed={count(CLIP_KEYS)} onReset={reset(CLIP_KEYS)}>
        <ToggleField label="Clip to text box" checked={config.customStyles.overflowHidden} onChange={(c) => handleStyleChange("overflowHidden", c)} />
        <ToggleField label="Clip to artboard" checked={config.customStyles.containerOverflow} onChange={(c) => handleStyleChange("containerOverflow", c)} />
      </Section>
    </>
  )
}

/** A colour that can also be switched off, without needing to know the CSS keyword for it. */
function ColorChoice({ label, none, value, onChange }: { label: string; none: { value: string; label: string }; value: string; onChange: (v: string) => void }) {
  const isNone = value === none.value
  return (
    <>
      <div className="flex h-8 items-center justify-between gap-3 pl-3">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <Segmented
        label={label}
        size="sm"
        className="w-44"
        value={isNone ? "none" : "custom"}
        options={[{ value: "none", label: none.label }, { value: "custom", label: "Custom" }]}
        onChange={(mode) => onChange(mode === "none" ? none.value : isNone ? inkForTheme() : value)}
        />
      </div>
      {!isNone && (isColorLike(value)
        ? <ColorField label={label} value={value} onChange={onChange} />
        : <TextField label={label} value={value} onChange={onChange} placeholder="#ffffff" />)}
    </>
  )
}
