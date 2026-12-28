"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import { SliderField } from "@/components/dial-controls"
import { RepeatFields } from "@/components/animation-controls"
import { Section } from "@/components/panel"
import { IconButton } from "@/components/tip"
import { Input } from "@/components/ui/input"

export default function TimelineSettingsPanel() {
  const project = useTimelineProjectStore((s) => s.project)
  const addLabel = useTimelineProjectStore((s) => s.addLabel)
  const removeLabel = useTimelineProjectStore((s) => s.removeLabel)
  const updateLabel = useTimelineProjectStore((s) => s.updateLabel)
  const updateSettings = useTimelineProjectStore((s) => s.updateSettings)

  const currentTime = useTimelineUiStore((s) => s.currentTime)

  const [labelName, setLabelName] = useState("")

  const handleAddLabel = () => {
    addLabel(labelName.trim() || `Label ${project.labels.length + 1}`, Math.round(currentTime * 100) / 100)
    setLabelName("")
  }

  const loopChanged = [project.repeat !== 0, project.repeatDelay !== 0, project.yoyo].filter(Boolean).length

  return (
    <>
      <Section title="Loop the sequence" changed={loopChanged} onReset={() => updateSettings({ repeat: 0, repeatDelay: 0, yoyo: false })}>
        <RepeatFields repeat={project.repeat} yoyo={project.yoyo} onChange={updateSettings} />
        {project.repeat !== 0 && (
          <SliderField label="Pause between" value={project.repeatDelay} min={0} max={10} step={0.1} onChange={(n) => updateSettings({ repeatDelay: n })} suffix="s" />
        )}
      </Section>

      <Section title="Labels" defaultOpen={project.labels.length > 0}>
        <div className="flex gap-1.5">
          <Input
            value={labelName}
            onChange={(e) => setLabelName(e.target.value)}
            placeholder={`Name a moment at ${currentTime.toFixed(2)}s`}
            aria-label="New label name"
            onKeyDown={(e) => { if (e.key === "Enter") handleAddLabel() }}
            className="h-8 flex-1 text-xs"
          />
          <IconButton label="Add label at the playhead" side="left" onClick={handleAddLabel} className="key shrink-0"><Plus className="h-4 w-4" /></IconButton>
        </div>
        {project.labels.map((label) => (
          <div key={label.id} className="well group flex h-9 items-center gap-1.5 rounded-md pl-3 pr-1">
            <input
              value={label.name}
              aria-label="Label name"
              onChange={(e) => updateLabel(label.id, { name: e.target.value })}
              className="min-w-0 flex-1 bg-transparent text-xs font-medium text-foreground"
            />
            <input
              type="number"
              step={0.1}
              value={label.time}
              aria-label={`Time for ${label.name}, in seconds`}
              onChange={(e) => updateLabel(label.id, { time: Math.max(0, parseFloat(e.target.value) || 0) })}
              className="w-12 bg-transparent text-right font-mono text-[11px] text-foreground tnum"
            />
            <span className="font-mono text-[11px] text-muted-foreground">s</span>
            <IconButton label={`Remove ${label.name}`} side="left" className="h-7 w-7 hover:text-destructive" onClick={() => removeLabel(label.id)}>
              <Trash2 className="h-3.5! w-3.5!" />
            </IconButton>
          </div>
        ))}
      </Section>
    </>
  )
}
