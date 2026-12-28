"use client"

import { useState, type ReactNode } from "react"
import { SiJavascript, SiReact, SiVuedotjs } from "react-icons/si"
import { useShallow } from "zustand/react/shallow"
import { generateCode } from "@/utils/code-generator"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useChromeStore, type ExportTrigger } from "@/store/use-chrome-store"
import type { PlaybackOptions } from "@/types/animation"
import { installCommand } from "@/utils/export-helpers"
import CodeBlock from "@/components/code-block"
import Segmented from "@/components/segmented"
import { Switch } from "@/components/ui/switch"

export type ExportFramework = "vanilla" | "react" | "vue"
export type ExportLanguage = "js" | "ts"

const FRAMEWORKS = [
  { value: "react", label: "React", icon: <SiReact className="h-3.5 w-3.5 shrink-0" /> },
  { value: "vue", label: "Vue", icon: <SiVuedotjs className="h-3.5 w-3.5 shrink-0" /> },
  { value: "vanilla", label: "Vanilla", icon: <SiJavascript className="h-3.5 w-3.5 shrink-0" /> },
] as const

const LANGUAGES = [
  { value: "ts", label: "TS" },
  { value: "js", label: "JS" },
] as const

const PARTS = [
  { value: "complete", label: "Whole component" },
  { value: "animation", label: "Just the animation" },
]

const TRIGGERS: { value: ExportTrigger; label: string }[] = [
  { value: "load", label: "On load" },
  { value: "scroll", label: "On scroll" },
  { value: "hover", label: "On hover" },
]

const EXTENSIONS: Record<ExportFramework, Record<ExportLanguage, string>> = {
  react: { ts: "tsx", js: "jsx" },
  vue: { ts: "vue", js: "vue" },
  vanilla: { ts: "ts", js: "js" },
}

interface CodeSource {
  framework: ExportFramework
  language: ExportLanguage
  onFrameworkChange: (fw: ExportFramework) => void
  onLanguageChange: (lang: ExportLanguage) => void
  generate: (framework: ExportFramework, language: ExportLanguage, playback: PlaybackOptions) => { animation: string; complete: string }
}

interface CodeGeneratorProps {
  /** External source — when omitted, reads/writes the playground store (default). */
  source?: CodeSource
  /** Which triggers make sense for this kind of document. */
  triggers?: ExportTrigger[]
  /** Base name for the exported file. */
  name?: string
  /** Extra views offered after the two code ones. */
  extraTabs?: { value: string; label: string; render: () => ReactNode }[]
}

export default function CodeGenerator({ source, name = "AnimatedText", triggers = ["load", "scroll", "hover"], extraTabs = [] }: CodeGeneratorProps) {
  const store = usePlaygroundStore(
    useShallow((s) => ({
      text: s.text,
      animationConfig: s.animationConfig,
      backgroundConfig: s.backgroundConfig,
      splitTextConfig: s.splitTextConfig,
      framework: s.selectedFramework,
      language: s.selectedLanguage,
      onFrameworkChange: s.setSelectedFramework,
      onLanguageChange: s.setSelectedLanguage,
    })),
  )
  const [part, setPart] = useState("complete")

  const { framework, language, onFrameworkChange, onLanguageChange } = source ?? store
  const extra = extraTabs.find((t) => t.value === part)
  const chosenTrigger = useChromeStore((s) => s.exportTrigger)
  const setTrigger = useChromeStore((s) => s.setExportTrigger)
  const reducedMotion = useChromeStore((s) => s.exportReducedMotion)
  const setReducedMotion = useChromeStore((s) => s.setExportReducedMotion)
  const trigger = triggers.includes(chosenTrigger) ? chosenTrigger : "load"
  const playback = { trigger, reducedMotion }
  const generated = source ? source.generate(framework, language, playback) : generateCode({ ...store, framework, language, playback })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented label="Framework" value={framework} options={FRAMEWORKS} onChange={onFrameworkChange} className="min-w-64 flex-1 sm:flex-none" />
        <Segmented label="Language" value={language} options={LANGUAGES} onChange={onLanguageChange} className="w-28" />
        <Segmented label="What to export" value={part} options={[...PARTS, ...extraTabs]} onChange={setPart} className="min-w-64 flex-1" />
      </div>
      {!extra && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segmented
            label="When it plays"
            size="sm"
            value={trigger}
            options={TRIGGERS.filter((t) => triggers.includes(t.value))}
            onChange={setTrigger}
            className="w-64"
          />
          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground">
            <Switch checked={reducedMotion} onCheckedChange={setReducedMotion} />
            Skip for people who prefer less motion
          </label>
        </div>
      )}
      {extra ? extra.render() : (
        <CodeBlock install={installCommand(framework)} fileName={`${name}.${EXTENSIONS[framework][language]}`} code={part === "animation" ? generated.animation : generated.complete} />
      )}
    </div>
  )
}
