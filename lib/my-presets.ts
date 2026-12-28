import { toast } from "sonner"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { useChromeStore } from "@/store/use-chrome-store"
import { MAX_PRESET_NAME, useLibraryStore } from "@/store/use-library-store"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useTimelineProjectStore } from "@/store/use-timeline-store"
import type { LibraryKind } from "@/types/library"

const newId = () => `mine-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

function refused(): false {
  toast.error("Couldn't save that. This browser's storage is full or turned off.")
  return false
}

/** The saved preset with this name, however it is capitalised. */
export const findMine = (kind: LibraryKind, name: string) =>
  useLibraryStore.getState()[kind].find((e) => e.name.toLowerCase() === name.trim().toLowerCase())

const openPresetId = (kind: LibraryKind) =>
  kind === "effects" ? usePlaygroundStore.getState().activePresetId : useTimelineProjectStore.getState().project.id

/** Working on one of your own suggests its name, so saving again updates it. */
export function suggestName(kind: LibraryKind): string {
  const id = openPresetId(kind)
  const own = useLibraryStore.getState()[kind].find((e) => e.id === id)
  if (own) return own.name
  const project = useTimelineProjectStore.getState().project.name
  const base = kind === "effects"
    ? ANIMATION_PRESETS.find((p) => p.id === id)?.name ?? "effect"
    : project === "Untitled Timeline" ? "sequence" : project
  const first = (/^my /i.test(base) ? base : `My ${base}`).slice(0, MAX_PRESET_NAME - 4).trim()
  let name = first
  for (let n = 2; findMine(kind, name); n++) name = `${first} ${n}`
  return name
}

/** Keeps what's on the canvas. An existing preset with the same name is replaced. */
export function saveMine(kind: LibraryKind, rawName: string, withStyle = true): boolean {
  const name = rawName.trim()
  const library = useLibraryStore.getState()
  // Another tab may have added this name since the panel was drawn
  library.load()
  const previous = findMine(kind, name)
  const saved = { id: previous?.id ?? newId(), name, savedAt: Date.now() }

  if (kind === "effects") {
    const { animationConfig, splitTextConfig, setActivePresetId } = usePlaygroundStore.getState()
    const { customStyles, ...motion } = animationConfig
    if (!library.put(kind, { ...saved, animationConfig: withStyle ? { ...motion, customStyles } : motion, splitTextConfig })) return refused()
    setActivePresetId(saved.id)
  } else {
    const { project, nameProject } = useTimelineProjectStore.getState()
    if (!library.put(kind, { ...saved, project: { ...project, id: saved.id, name } })) return refused()
    nameProject(saved.id, name)
  }

  // Make sure the new one is in view, whichever category was open
  const { presetCategory, setPresetCategory } = useChromeStore.getState()
  if (presetCategory[kind] !== "all") setPresetCategory(kind, "mine")
  if (previous) {
    toast(`Replaced ${name}`, { action: { label: "Undo", onClick: () => void (library.put(kind, previous) || refused()) } })
  } else {
    toast.success(`Saved ${name}`)
  }
  return true
}

export function renameMine(kind: LibraryKind, id: string, name: string): boolean {
  const library = useLibraryStore.getState()
  const entry = library[kind].find((e) => e.id === id)
  if (!entry) return true
  if (!library.put(kind, { ...entry, name: name.trim() })) return refused()
  const { project, nameProject } = useTimelineProjectStore.getState()
  if (project.id === id) nameProject(id, name.trim())
  return true
}

export function deleteMine(kind: LibraryKind, id: string) {
  const library = useLibraryStore.getState()
  const index = library[kind].findIndex((e) => e.id === id)
  const entry = library[kind][index]
  if (!entry) return
  if (!library.remove(kind, id)) {
    refused()
    return
  }
  toast(`Deleted ${entry.name}`, { action: { label: "Undo", onClick: () => void (library.put(kind, entry, index) || refused()) } })
}
