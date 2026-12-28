"use client"

import { useRef } from "react"
import { toast } from "sonner"
import { Download, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import CodeBlock from "@/components/code-block"
import CodeGenerator from "@/components/code-generator"
import ExportDialog, { type ExportDialogProps } from "@/components/export-dialog"
import { sanitizeTimeline } from "@/lib/document"
import { withTimelineUndo } from "@/lib/timeline-undo"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import { generateTimelineCode, generateTimelineJson } from "@/utils/timeline-code-generator"

export default function TimelineExportDialog(props: ExportDialogProps) {
  const project = useTimelineProjectStore((s) => s.project)
  const loadProject = useTimelineProjectStore((s) => s.loadProject)
  const framework = useTimelineUiStore((s) => s.exportFramework)
  const language = useTimelineUiStore((s) => s.exportLanguage)
  const setFramework = useTimelineUiStore((s) => s.setExportFramework)
  const setLanguage = useTimelineUiStore((s) => s.setExportLanguage)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const json = generateTimelineJson(project)

  const download = () => {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = `${project.name.replace(/\s+/g, "-").toLowerCase() || "timeline"}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const open = async (file: File) => {
    try {
      const timeline = sanitizeTimeline(JSON.parse(await file.text()))
      if (!timeline) {
        toast.error("That file isn't a TExP timeline.")
        return
      }
      withTimelineUndo(`Opened ${file.name}`, () => {
        useTimelineUiStore.getState().setSelectedItem(null)
        loadProject(timeline)
      })
    } catch {
      toast.error("That file isn't valid JSON.")
    }
  }

  return (
    <ExportDialog {...props}>
      <CodeGenerator
        name="Timeline"
        triggers={["load", "scroll"]}
        source={{
          framework,
          language,
          onFrameworkChange: setFramework,
          onLanguageChange: setLanguage,
          generate: (fw, lang, playback) => generateTimelineCode({ project, framework: fw, language: lang, playback }),
        }}
        extraTabs={[
          {
            value: "json",
            label: "Project file",
            render: () => (
              <>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={download}><Download /> Save file</Button>
                  <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => fileInputRef.current?.click()}><Upload /> Open file</Button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    aria-label="Open a timeline file"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void open(file)
                      e.target.value = ""
                    }}
                  />
                </div>
                <CodeBlock fileName="timeline.json" code={json} />
              </>
            ),
          },
        ]}
      />
    </ExportDialog>
  )
}
