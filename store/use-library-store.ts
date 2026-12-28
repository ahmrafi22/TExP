import { create } from "zustand"
import { NO_LIMITS, sanitizeAnimation, sanitizeSplit, sanitizeTimeline } from "@/lib/document"
import type { Library, LibraryKind } from "@/types/library"

// The visitor's own presets. They live in this browser and nowhere else.

const LIBRARY_KEY = "texp-mine-v1"
export const MAX_PRESET_NAME = 32
const MINE_ID = /^mine-[\w-]{1,40}$/

const listOf = (v: unknown): Record<string, unknown>[] =>
  Array.isArray(v) ? v.filter((entry) => entry && typeof entry === "object" && MINE_ID.test(entry.id)) : []

/** Always read from storage, never from memory: another tab may have saved since. */
function read(): Library {
  try {
    const raw = JSON.parse(localStorage.getItem(LIBRARY_KEY) ?? "null")
    const base = (entry: Record<string, unknown>) => ({
      id: entry.id as string,
      name: (typeof entry.name === "string" && entry.name.trim().slice(0, MAX_PRESET_NAME)) || "Untitled",
      savedAt: Number(entry.savedAt) || 0,
    })
    return {
      effects: listOf(raw?.effects).map((entry) => {
        const { customStyles, ...motion } = sanitizeAnimation(entry.animationConfig)
        const styled = !!(entry.animationConfig as { customStyles?: unknown } | undefined)?.customStyles
        return {
          ...base(entry),
          animationConfig: styled ? { ...motion, customStyles } : motion,
          splitTextConfig: sanitizeSplit(entry.splitTextConfig),
        }
      }),
      sequences: listOf(raw?.sequences).flatMap((entry) => {
        const project = sanitizeTimeline(entry.project, NO_LIMITS)
        return project ? [{ ...base(entry), project }] : []
      }),
    }
  } catch {
    return { effects: [], sequences: [] }
  }
}

interface LibraryState extends Library {
  load: () => void
  /** Adds a preset, or replaces the one with the same id. False when the browser won't store it. */
  put: <K extends LibraryKind>(kind: K, entry: Library[K][number], index?: number) => boolean
  remove: (kind: LibraryKind, id: string) => boolean
}

export const useLibraryStore = create<LibraryState>((set) => {
  const write = (library: Library) => {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(library))
    } catch {
      return false
    }
    // Show what was really stored, so a refresh can't change anything
    set(read())
    return true
  }
  return {
    effects: [],
    sequences: [],
    load: () => set(read()),
    put: (kind, entry, index = 0) => {
      const library = read()
      const list: { id: string }[] = library[kind]
      const existing = list.findIndex((e) => e.id === entry.id)
      if (existing >= 0) list[existing] = entry
      else list.splice(index, 0, entry)
      return write(library)
    },
    remove: (kind, id) => {
      const library = read()
      return write({ ...library, [kind]: (library[kind] as { id: string }[]).filter((e) => e.id !== id) })
    },
  }
})

/** Keeps the list right when presets are saved in another tab. */
export function watchLibrary(): () => void {
  const { load } = useLibraryStore.getState()
  load()
  // A null key means everything was cleared
  const onStorage = (event: StorageEvent) => { if (event.key === LIBRARY_KEY || event.key === null) load() }
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}
