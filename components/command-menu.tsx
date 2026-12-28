"use client"

import { useEffect } from "react"
import { useTheme } from "next-themes"
import { useLibraryStore } from "@/store/use-library-store"
import { ANIMATION_PRESETS, PRESET_CATEGORIES } from "@/lib/presets"
import { TIMELINE_PRESETS, TIMELINE_PRESET_CATEGORY_LABELS } from "@/lib/timeline-presets"
import { applySequencePreset } from "@/components/timeline-presets-panel"
import { copyShareLink, listRecentWork, openRecentWork } from "@/lib/session"
import { getStudioBridge } from "@/lib/studio-bridge"
import { isTypingTarget } from "@/lib/keyboard"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useChromeStore } from "@/store/use-chrome-store"
import { useTimelineUiStore } from "@/store/use-timeline-store"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command"

export default function CommandMenu() {
  const { resolvedTheme, setTheme } = useTheme()
  const open = useChromeStore((state) => state.commandOpen)
  const setOpen = useChromeStore((state) => state.setCommandOpen)
  const setShortcutsOpen = useChromeStore((state) => state.setShortcutsOpen)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen(!useChromeStore.getState().commandOpen)
        return
      }
      if (event.key === "?" && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target)) {
        event.preventDefault()
        setShortcutsOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [setOpen, setShortcutsOpen])

  const setPresetDialog = useChromeStore((state) => state.setPresetDialog)
  const { effects, sequences } = useLibraryStore()

  const close = () => setOpen(false)
  const applyEffect = (id: string) => {
    close()
    usePlaygroundStore.getState().setActiveMode("text")
    usePlaygroundStore.getState().applyPreset(id)
    window.setTimeout(() => getStudioBridge()?.replay(), 60)
  }
  const applySequence = (preset: Parameters<typeof applySequencePreset>[0]) => {
    close()
    usePlaygroundStore.getState().setActiveMode("timeline")
    applySequencePreset(preset)
  }
  const recent = open ? listRecentWork() : []

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Search presets and commands" />
      <CommandList>
        <CommandEmpty>No matches.</CommandEmpty>
        <CommandGroup heading="Studio">
          <CommandItem
            value="play animation"
            onSelect={() => {
              close()
              const mode = usePlaygroundStore.getState().activeMode
              if (mode === "timeline") useTimelineUiStore.getState().requestAutoplay()
              else getStudioBridge()?.play()
            }}
          >
            Play
            <CommandShortcut>Space</CommandShortcut>
          </CommandItem>
          <CommandItem
            value="export get code video mp4"
            onSelect={() => {
              close()
              getStudioBridge()?.openExport()
            }}
          >
            Export code or video
          </CommandItem>
          <CommandItem
            value="share copy link"
            onSelect={() => {
              close()
              void copyShareLink()
            }}
          >
            Copy share link
          </CommandItem>
          <CommandItem
            value="save as my own preset"
            onSelect={() => {
              close()
              setPresetDialog({ kind: usePlaygroundStore.getState().activeMode === "timeline" ? "sequences" : "effects" })
            }}
          >
            Save as your own preset
          </CommandItem>
          <CommandItem
            value="switch to text mode"
            onSelect={() => {
              close()
              usePlaygroundStore.getState().setActiveMode("text")
            }}
          >
            Text mode
          </CommandItem>
          <CommandItem
            value="switch to timeline mode"
            onSelect={() => {
              close()
              usePlaygroundStore.getState().setActiveMode("timeline")
            }}
          >
            Timeline mode
          </CommandItem>
          <CommandItem
            value="reset motion"
            onSelect={() => {
              close()
              getStudioBridge()?.resetMotion()
            }}
          >
            Reset motion
          </CommandItem>
        </CommandGroup>
        {recent.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Recent work">
              {recent.map((work) => (
                <CommandItem
                  key={work.at}
                  value={`recent work ${work.name} ${work.at}`}
                  onSelect={() => {
                    close()
                    openRecentWork(work.at)
                  }}
                >
                  <span className="truncate">{work.name}</span>
                  <CommandShortcut>
                    {work.mode === "timeline" ? "Timeline" : "Text"}, {new Date(work.at).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        {effects.length + sequences.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="My presets">
              {effects.map((effect) => (
                <CommandItem key={effect.id} value={`my effect ${effect.name}`} onSelect={() => applyEffect(effect.id)}>
                  <span className="truncate">{effect.name}</span>
                  <CommandShortcut>Text</CommandShortcut>
                </CommandItem>
              ))}
              {sequences.map((sequence) => (
                <CommandItem key={sequence.id} value={`my sequence ${sequence.name}`} onSelect={() => applySequence(sequence)}>
                  <span className="truncate">{sequence.name}</span>
                  <CommandShortcut>Timeline</CommandShortcut>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        <CommandSeparator />
        <CommandGroup heading="Text presets">
          {ANIMATION_PRESETS.map((preset) => (
            <CommandItem
              key={preset.id}
              value={`preset ${preset.name} ${preset.category}`}
              onSelect={() => applyEffect(preset.id)}
            >
              {preset.name}
              <CommandShortcut>{PRESET_CATEGORIES.find((c) => c.id === preset.category)?.label}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Sequence presets">
          {TIMELINE_PRESETS.map((preset) => (
            <CommandItem
              key={preset.id}
              value={`sequence ${preset.name} ${preset.category}`}
              onSelect={() => applySequence(preset)}
            >
              {preset.name}
              <CommandShortcut>{TIMELINE_PRESET_CATEGORY_LABELS[preset.category]}</CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="App">
          <CommandItem
            value="toggle theme"
            onSelect={() => {
              close()
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }}
          >
            {resolvedTheme === "dark" ? "Use light theme" : "Use dark theme"}
          </CommandItem>
          <CommandItem
            value="keyboard shortcuts"
            onSelect={() => {
              close()
              setShortcutsOpen(true)
            }}
          >
            Keyboard shortcuts
            <CommandShortcut>?</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
