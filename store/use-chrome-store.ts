import { create } from "zustand"
import type { LibraryKind } from "@/types/library"

export type InspectorTab = "motion" | "style"
export type TimelinePanel = "tracks" | "presets"
export type SaveState = "idle" | "saved" | "failed"
export type ExportTrigger = "load" | "scroll" | "hover"

/** Asks for a name: for what's on the canvas, or for a saved preset when `rename` has its id. */
export interface PresetDialogRequest {
  kind: LibraryKind
  rename?: string
}

const AUTO_REPLAY_KEY = "texp-auto-replay"

interface ChromeState {
  commandOpen: boolean
  shortcutsOpen: boolean
  inspectorTab: InspectorTab
  timelinePanel: TimelinePanel
  /** Replay the canvas whenever a motion setting changes. */
  autoReplay: boolean
  saveState: SaveState
  /** When exported code should play, and whether it honours reduced motion. */
  exportTrigger: ExportTrigger
  exportReducedMotion: boolean
  presetDialog: PresetDialogRequest | null
  /** Category open in each preset panel: "all", "mine" or a built-in one. */
  presetCategory: Record<LibraryKind, string>
  setPresetDialog: (request: PresetDialogRequest | null) => void
  setPresetCategory: (kind: LibraryKind, category: string) => void
  setCommandOpen: (open: boolean) => void
  setShortcutsOpen: (open: boolean) => void
  setInspectorTab: (tab: InspectorTab) => void
  setTimelinePanel: (panel: TimelinePanel) => void
  setAutoReplay: (on: boolean) => void
  setSaveState: (state: SaveState) => void
  setExportTrigger: (trigger: ExportTrigger) => void
  setExportReducedMotion: (on: boolean) => void
  /** Called after mount so the server and first client render agree. */
  loadPreferences: () => void
}

export const useChromeStore = create<ChromeState>((set) => ({
  commandOpen: false,
  shortcutsOpen: false,
  inspectorTab: "motion",
  timelinePanel: "tracks",
  autoReplay: true,
  saveState: "idle",
  exportTrigger: "load",
  exportReducedMotion: true,
  presetDialog: null,
  presetCategory: { effects: "all", sequences: "all" },
  setPresetDialog: (presetDialog) => set({ presetDialog }),
  setPresetCategory: (kind, category) => set((s) => ({ presetCategory: { ...s.presetCategory, [kind]: category } })),
  setCommandOpen: (commandOpen) => set({ commandOpen }),
  setShortcutsOpen: (shortcutsOpen) => set({ shortcutsOpen }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  setTimelinePanel: (timelinePanel) => set({ timelinePanel }),
  setSaveState: (saveState) => set({ saveState }),
  setExportTrigger: (exportTrigger) => set({ exportTrigger }),
  setExportReducedMotion: (exportReducedMotion) => set({ exportReducedMotion }),
  setAutoReplay: (autoReplay) => {
    set({ autoReplay })
    try {
      localStorage.setItem(AUTO_REPLAY_KEY, autoReplay ? "1" : "0")
    } catch {
      /* private browsing — the choice just lasts for this visit */
    }
  },
  loadPreferences: () => {
    try {
      const saved = localStorage.getItem(AUTO_REPLAY_KEY)
      if (saved) set({ autoReplay: saved === "1" })
    } catch {
      /* private browsing — keep the default */
    }
  },
}))
