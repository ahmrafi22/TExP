"use client"

import { useMemo, useState } from "react"
import { ArrowRight, RotateCcw } from "lucide-react"
import CodeGenerator, { type ExportFramework, type ExportLanguage } from "@/components/code-generator"
import ScenePlayer from "@/components/scene-player"
import { IconButton } from "@/components/tip"
import { encodeLink, type SharedDocument } from "@/lib/document"
import { computeBackgroundStyles } from "@/lib/animation-engine"
import { generateCode } from "@/utils/code-generator"
import { generateTimelineCode } from "@/utils/timeline-code-generator"

interface EffectWorkbenchProps {
  doc: SharedDocument
  name: string
  studioHref: string
}

/** Try the effect with your own words, then take the code or open it in the studio. */
export default function EffectWorkbench({ doc: original, name, studioHref }: EffectWorkbenchProps) {
  const [text, setText] = useState(original.mode === "text" ? original.text.text : "")
  const [playKey, setPlayKey] = useState(0)
  const [framework, setFramework] = useState<ExportFramework>("react")
  const [language, setLanguage] = useState<ExportLanguage>("ts")

  const doc = useMemo<SharedDocument>(
    () => (original.mode === "text" ? { mode: "text", text: { ...original.text, text: text || " " } } : original),
    [original, text],
  )

  const openStudio = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    // The plain link opens the preset; with the visitor's own words, send those along
    if (doc.mode !== "text" || text === (original.mode === "text" ? original.text.text : "") || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    window.location.assign(`/studio${await encodeLink(doc)}`)
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_var(--border)]">
        <div
          className="stage canvas-grid relative h-[min(420px,52vh)] overflow-hidden bg-canvas-bg"
          style={doc.mode === "text" ? (computeBackgroundStyles(doc.text.backgroundConfig) ?? undefined) : undefined}
        >
          <ScenePlayer doc={doc} playKey={playKey} label={`${name} playing`} />
        </div>
        <div className="flex flex-wrap items-center gap-3 border-t border-border p-3">
          {doc.mode === "text" && (
            <label className="well flex h-10 min-w-48 flex-1 items-center gap-3 rounded-md pl-3 pr-2 text-sm outline-2 outline-transparent focus-within:outline-ring">
              <span className="shrink-0 text-xs text-muted-foreground">Your text</span>
              <input
                value={text}
                maxLength={120}
                onChange={(e) => setText(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-foreground outline-none!"
              />
            </label>
          )}
          <IconButton label="Play again" side="top" className="key h-10 w-10 text-foreground" onClick={() => setPlayKey((k) => k + 1)}>
            <RotateCcw className="h-4 w-4" />
          </IconButton>
          <a
            href={studioHref}
            onClick={openStudio}
            className="key-primary mb-[3px] ml-auto flex h-10 items-center gap-2 rounded-full px-5 text-[13px] font-semibold active:translate-y-0.5"
          >
            Open in the studio <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>

      <section aria-labelledby="code" className="flex flex-col gap-4">
        <h2 id="code" className="text-lg font-semibold">Copy the code</h2>
        <div className="flex h-[620px] flex-col">
          <CodeGenerator
            name={doc.mode === "text" ? "AnimatedText" : "Timeline"}
            triggers={doc.mode === "text" ? undefined : ["load", "scroll"]}
            source={{
              framework,
              language,
              onFrameworkChange: setFramework,
              onLanguageChange: setLanguage,
              generate: (fw, lang, playback) =>
                doc.mode === "text"
                  ? generateCode({ ...doc.text, framework: fw, language: lang, playback })
                  : generateTimelineCode({ project: doc.timeline, framework: fw, language: lang, playback }),
            }}
          />
        </div>
      </section>
    </div>
  )
}
