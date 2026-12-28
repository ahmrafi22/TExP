import { create } from "zustand"
import type { AnimationConfig, BackgroundConfig, SplitTextConfig, HistoryEntry } from "@/types/animation"
import { ANIMATION_PRESETS } from "@/lib/presets"
import {
  defaultAnimationConfig,
  defaultBackgroundConfig,
  defaultPreviewText,
  defaultSplitTextConfig,
  resolvePreset,
} from "@/lib/defaults"
import { useLibraryStore } from "@/store/use-library-store"
import { describeHistoryChanges, diffHistoryState, type HistorySnapshot } from "@/lib/history-diff"

// The defaults live outside the store so server-rendered pages can use them.
export {
  defaultAnimationConfig,
  defaultBackgroundConfig,
  defaultPreviewText,
  defaultSplitTextConfig,
} from "@/lib/defaults"

// ── Store types ────────────────────────────────────────────────────────────────

interface PlaygroundState {
  // core state
  text: string
  animationConfig: AnimationConfig
  backgroundConfig: BackgroundConfig
  splitTextConfig: SplitTextConfig
  activePresetId: string | null
  isAnimating: boolean

  // history state
  history: HistoryEntry[]
  historyIndex: number

  // UI state
  selectedFramework: "vanilla" | "react" | "vue"
  selectedLanguage: "js" | "ts"
  activeTab: string
  sidebarOpen: boolean
  activeMode: "text" | "timeline" // top-level mode switcher

  // actions
  setText: (text: string, label?: string) => void
  setAnimationConfig: (config: AnimationConfig, label?: string) => void
  setBackgroundConfig: (config: BackgroundConfig, label?: string) => void
  setSplitTextConfig: (config: SplitTextConfig, label?: string) => void
  setActivePresetId: (id: string | null) => void
  setIsAnimating: (val: boolean) => void
  setSelectedFramework: (fw: "vanilla" | "react" | "vue") => void
  setSelectedLanguage: (lang: "js" | "ts") => void
  setActiveTab: (tab: string) => void
  setSidebarOpen: (open: boolean) => void
  setActiveMode: (mode: "text" | "timeline") => void
  hydrateDocument: (doc: {
    text: string
    animationConfig: AnimationConfig
    backgroundConfig: BackgroundConfig
    splitTextConfig: SplitTextConfig
    activePresetId: string | null
  }, label: string) => void

  // history actions
  _flushPendingTextHistory: () => void
  _pendingTextRecord?: boolean
  _textHistoryTimer?: ReturnType<typeof setTimeout> | null
  _recordHistory: (newState: HistorySnapshot, explicitLabel?: string, presetId?: string | null) => void
  undo: () => void
  redo: () => void
  jumpToHistory: (index: number) => void
  clearHistory: () => void

  // compound actions
  applyPreset: (presetId: string) => void
  resetAllSettings: () => void
  resetAnimationProperties: () => void
  resetCustomCSS: () => void
}

const MAX_HISTORY = 30
const TEXT_HISTORY_DEBOUNCE_MS = 600
const HISTORY_COALESCE_MS = 700

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value))
}

export const usePlaygroundStore = create<PlaygroundState>((set, get) => ({
  // initial state
  // Deep-clone defaults so nested objects (fromValues, customStyles, filter,
  // gradient) are never shared with the module-level constants.
  text: defaultPreviewText,
  animationConfig: deepClone(defaultAnimationConfig),
  backgroundConfig: deepClone(defaultBackgroundConfig),
  splitTextConfig: { ...defaultSplitTextConfig },
  activePresetId: null,
  isAnimating: false,
  selectedFramework: "react",
  selectedLanguage: "ts",
  activeTab: "presets",
  sidebarOpen: false,
  activeMode: "text",

  history: [
    {
      id: "init",
      timestamp: Date.now(),
      label: "Initial state",
      state: {
        text: defaultPreviewText,
        animationConfig: deepClone(defaultAnimationConfig),
        backgroundConfig: deepClone(defaultBackgroundConfig),
        splitTextConfig: { ...defaultSplitTextConfig },
      },
    },
  ],
  historyIndex: 0,

  /**
   * Text edits fire per keystroke; without debouncing, typing a sentence floods
   * the whole 30-entry history. Edits are coalesced into one entry after a
   * short pause. The flush runs before every other recorded action (and before
   * undo/redo/jumps) so relative ordering is preserved.
   */
  _flushPendingTextHistory: () => {
    const s = get() as PlaygroundState & { _textHistoryTimer?: ReturnType<typeof setTimeout> | null }
    if (s._textHistoryTimer) {
      clearTimeout(s._textHistoryTimer)
      s._textHistoryTimer = null
    }
    if (s._pendingTextRecord) {
      s._pendingTextRecord = false
      s._recordHistory({
        text: s.text,
        animationConfig: s.animationConfig,
        backgroundConfig: s.backgroundConfig,
        splitTextConfig: s.splitTextConfig,
      })
    }
  },

  // helper to record history. Identical values are ignored. A drag of the
  // same fields rewrites the latest step instead of adding one per tick.
  _recordHistory: (newState, explicitLabel, presetId) => {
    ;(get() as PlaygroundState & { _flushPendingTextHistory: () => void })._flushPendingTextHistory()
    const { history, historyIndex } = get()
    const current = history[historyIndex]
    if (!current) return

    const changes = diffHistoryState(current.state, newState)
    if (!explicitLabel && changes.length === 0) return

    const described = describeHistoryChanges(changes)
    const now = Date.now()
    const atTip = historyIndex === history.length - 1
    const canCoalesce =
      !explicitLabel &&
      atTip &&
      historyIndex > 0 &&
      !!current.coalesceKey &&
      current.coalesceKey === described.coalesceKey &&
      now - current.timestamp < HISTORY_COALESCE_MS

    if (canCoalesce) {
      const origin = history[historyIndex - 1].state
      const originChanges = diffHistoryState(origin, newState)
      if (originChanges.length === 0) {
        set({ history: history.slice(0, historyIndex), historyIndex: historyIndex - 1 })
        return
      }
      const fromOrigin = describeHistoryChanges(originChanges)
      const nextHistory = history.slice()
      nextHistory[historyIndex] = {
        ...current,
        timestamp: now,
        label: fromOrigin.label,
        detail: fromOrigin.detail,
        coalesceKey: fromOrigin.coalesceKey,
        state: deepClone(newState),
      }
      set({ history: nextHistory })
      return
    }

    const sliced = history.slice(0, historyIndex + 1)
    if (sliced.length >= MAX_HISTORY) sliced.shift()
    const entry: HistoryEntry = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: now,
      label: explicitLabel ?? described.label,
      detail: described.detail || undefined,
      coalesceKey: explicitLabel ? undefined : described.coalesceKey,
      presetId: presetId === undefined ? get().activePresetId : presetId,
      state: deepClone(newState),
    }
    set({
      history: [...sliced, entry],
      historyIndex: sliced.length,
    })
  },

  // simple setters with history recording
  setText: (text) => {
    set({ text })
    const s = get() as PlaygroundState & { _textHistoryTimer?: ReturnType<typeof setTimeout> | null; _pendingTextRecord?: boolean }
    s._pendingTextRecord = true
    if (s._textHistoryTimer) clearTimeout(s._textHistoryTimer)
    s._textHistoryTimer = setTimeout(() => {
      ;(get() as PlaygroundState & { _flushPendingTextHistory: () => void })._flushPendingTextHistory()
    }, TEXT_HISTORY_DEBOUNCE_MS)
  },

  setAnimationConfig: (animationConfig, label) => {
    const state = get()
    if (JSON.stringify(state.animationConfig) === JSON.stringify(animationConfig)) return
    const newState = { text: state.text, animationConfig, backgroundConfig: state.backgroundConfig, splitTextConfig: state.splitTextConfig }
    state._recordHistory(newState, label)
    set({ animationConfig })
  },

  setBackgroundConfig: (backgroundConfig, label) => {
    const state = get()
    if (JSON.stringify(state.backgroundConfig) === JSON.stringify(backgroundConfig)) return
    const newState = { text: state.text, animationConfig: state.animationConfig, backgroundConfig, splitTextConfig: state.splitTextConfig }
    state._recordHistory(newState, label)
    set({ backgroundConfig })
  },

  setSplitTextConfig: (splitTextConfig, label) => {
    const state = get()
    if (JSON.stringify(state.splitTextConfig) === JSON.stringify(splitTextConfig)) return
    const newState = { text: state.text, animationConfig: state.animationConfig, backgroundConfig: state.backgroundConfig, splitTextConfig }
    state._recordHistory(newState, label)
    set({ splitTextConfig })
  },

  // The current step remembers it too, so undo and redo keep the right tile marked
  setActivePresetId: (id) => {
    get()._flushPendingTextHistory()
    set((s) => ({
      activePresetId: id,
      history: s.history.map((entry, i) => (i === s.historyIndex ? { ...entry, presetId: id } : entry)),
    }))
  },
  setIsAnimating: (val) => set({ isAnimating: val }),
  setSelectedFramework: (fw) => set({ selectedFramework: fw }),
  setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveMode: (mode) => set({ activeMode: mode }),

  hydrateDocument: (doc, label) => {
    const current = get()
    if (current._textHistoryTimer) {
      clearTimeout(current._textHistoryTimer)
      current._textHistoryTimer = null
    }
    current._pendingTextRecord = false
    const snapshot = {
      text: doc.text,
      animationConfig: deepClone(doc.animationConfig),
      backgroundConfig: deepClone(doc.backgroundConfig),
      splitTextConfig: deepClone(doc.splitTextConfig),
    }
    set({
      ...snapshot,
      activePresetId: doc.activePresetId,
      isAnimating: false,
      history: [
        {
          id: "opened",
          timestamp: Date.now(),
          label,
          presetId: doc.activePresetId,
          state: snapshot,
        },
      ],
      historyIndex: 0,
    })
  },

  // History navigation
  undo: () => {
    get()._flushPendingTextHistory()
    const { history, historyIndex } = get()
    if (historyIndex > 0) {
      const target = history[historyIndex - 1]
      set({
        historyIndex: historyIndex - 1,
        activePresetId: target.presetId ?? null,
        text: target.state.text,
        animationConfig: deepClone(target.state.animationConfig),
        backgroundConfig: deepClone(target.state.backgroundConfig),
        splitTextConfig: deepClone(target.state.splitTextConfig),
      })
    }
  },

  redo: () => {
    get()._flushPendingTextHistory()
    const { history, historyIndex } = get()
    if (historyIndex < history.length - 1) {
      const target = history[historyIndex + 1]
      set({
        historyIndex: historyIndex + 1,
        activePresetId: target.presetId ?? null,
        text: target.state.text,
        animationConfig: deepClone(target.state.animationConfig),
        backgroundConfig: deepClone(target.state.backgroundConfig),
        splitTextConfig: deepClone(target.state.splitTextConfig),
      })
    }
  },

  jumpToHistory: (index) => {
    get()._flushPendingTextHistory()
    const { history } = get()
    if (index >= 0 && index < history.length) {
      const target = history[index]
      set({
        historyIndex: index,
        activePresetId: target.presetId ?? null,
        text: target.state.text,
        animationConfig: deepClone(target.state.animationConfig),
        backgroundConfig: deepClone(target.state.backgroundConfig),
        splitTextConfig: deepClone(target.state.splitTextConfig),
      })
    }
  },

  clearHistory: () => {
    get()._flushPendingTextHistory()
    const state = get()
    const freshEntry: HistoryEntry = {
      id: "reset-" + Date.now(),
      timestamp: Date.now(),
      label: "Reset history",
      presetId: state.activePresetId,
      state: {
        text: state.text,
        animationConfig: JSON.parse(JSON.stringify(state.animationConfig)),
        backgroundConfig: JSON.parse(JSON.stringify(state.backgroundConfig)),
        splitTextConfig: JSON.parse(JSON.stringify(state.splitTextConfig)),
      },
    }
    set({ history: [freshEntry], historyIndex: 0 })
  },

  // compound actions
  applyPreset: (presetId) => {
    const preset =
      ANIMATION_PRESETS.find((p) => p.id === presetId) ??
      useLibraryStore.getState().effects.find((p) => p.id === presetId)
    if (!preset) return

    const state = get()

    const { animationConfig: newAnimConfig, splitTextConfig: newSplitConfig } =
      resolvePreset(preset, state.animationConfig.customStyles)

    const newState = {
      text: state.text,
      animationConfig: newAnimConfig,
      backgroundConfig: state.backgroundConfig,
      splitTextConfig: newSplitConfig,
    }

    state._recordHistory(newState, preset.name, presetId)

    set({
      animationConfig: newAnimConfig,
      splitTextConfig: newSplitConfig,
      activePresetId: presetId,
    })
  },

  resetAllSettings: () => {
    const state = get()
    const defState = {
      text: defaultPreviewText,
      animationConfig: deepClone(defaultAnimationConfig),
      backgroundConfig: deepClone(defaultBackgroundConfig),
      splitTextConfig: { ...defaultSplitTextConfig },
    }
    state._recordHistory(defState, "Reset all", null)
    set({
      ...defState,
      isAnimating: false,
      activePresetId: null,
    })
  },

  resetAnimationProperties: () => {
    const state = get()
    const newAnimConfig: AnimationConfig = {
      ...deepClone(defaultAnimationConfig),
      customStyles: state.animationConfig.customStyles,
    }
    const newState = {
      text: state.text,
      animationConfig: newAnimConfig,
      backgroundConfig: state.backgroundConfig,
      splitTextConfig: { ...defaultSplitTextConfig },
    }
    state._recordHistory(newState, "Reset motion", null)
    set({
      animationConfig: newAnimConfig,
      splitTextConfig: { ...defaultSplitTextConfig },
      isAnimating: false,
      activePresetId: null,
    })
  },

  resetCustomCSS: () => {
    const state = get()
    const newAnimConfig = {
      ...state.animationConfig,
      customStyles: { ...defaultAnimationConfig.customStyles },
    }
    const newState = {
      text: state.text,
      animationConfig: newAnimConfig,
      backgroundConfig: state.backgroundConfig,
      splitTextConfig: state.splitTextConfig,
    }
    state._recordHistory(newState, "Reset type")
    set({
      animationConfig: newAnimConfig,
    })
  },
}))
