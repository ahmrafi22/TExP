import { toast } from "sonner"
import {
  decodeLink,
  encodeLink,
  NO_LIMITS,
  sanitizeText,
  sanitizeTimeline,
  type SharedDocument,
  type TextDocument,
} from "@/lib/document"
import { getStudioBridge } from "@/lib/studio-bridge"
import { useLibraryStore, watchLibrary } from "@/store/use-library-store"
import { useChromeStore } from "@/store/use-chrome-store"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"
import type { TimelineProject } from "@/types/timeline"

// Work is kept in this browser. Nothing here talks to a server.

const SESSION_KEY = "texp-session-v1"
/** Work set aside when the visitor moved on to something opened from a link. */
const RECENT_KEY = "texp-recent-v1"
const MAX_RECENT = 8
const SAVE_DELAY_MS = 500

interface Session {
  mode: "text" | "timeline"
  text: TextDocument
  timeline: TimelineProject
}

function capture(): Session {
  const s = usePlaygroundStore.getState()
  return {
    mode: s.activeMode,
    text: {
      text: s.text,
      animationConfig: s.animationConfig,
      backgroundConfig: s.backgroundConfig,
      splitTextConfig: s.splitTextConfig,
      activePresetId: s.activePresetId,
    },
    timeline: useTimelineProjectStore.getState().project,
  }
}

function parse(raw: { mode?: unknown; text?: unknown; timeline?: unknown } | null): Session | null {
  const timeline = sanitizeTimeline(raw?.timeline, NO_LIMITS)
  if (!raw || !timeline) return null
  const text = sanitizeText(raw.text, NO_LIMITS)
  // Links can't point at someone's own presets, but the visitor's own session can
  const presetId = (raw.text as { activePresetId?: unknown } | undefined)?.activePresetId
  const own = useLibraryStore.getState().effects.find((e) => e.id === presetId)
  if (own) text.activePresetId = own.id
  return { mode: raw.mode === "timeline" ? "timeline" : "text", text, timeline }
}

function readSaved(): Session | null {
  try {
    return parse(JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null"))
  } catch {
    return null
  }
}

// ── Recent work ───────────────────────────────────────────────────────────────

interface Recent {
  at: number
  session: Session
}

function readRecent(): Recent[] {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
    if (!Array.isArray(raw)) return []
    return raw.flatMap((entry) => {
      const session = parse(entry?.session ?? null)
      return session ? [{ at: Number(entry.at) || 0, session }] : []
    })
  } catch {
    return []
  }
}

/** Pictures are left out: eight of them would never fit in the browser's storage. */
function setAside(session: Session) {
  const { backgroundConfig } = session.text
  const lighter = { ...session, text: { ...session.text, backgroundConfig: { ...backgroundConfig, image: null } } }
  const others = readRecent().filter((r) => workOf(r.session) !== workOf(lighter))
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([{ at: Date.now(), session: lighter }, ...others].slice(0, MAX_RECENT)))
  } catch {
    /* storage is full — the current work still takes priority */
  }
}

export interface RecentWork {
  at: number
  name: string
  mode: Session["mode"]
}

export const listRecentWork = (): RecentWork[] =>
  readRecent().map(({ at, session }) => ({
    at,
    mode: session.mode,
    name: (session.mode === "text" ? session.text.text.trim() : session.timeline.name) || "Untitled",
  }))

/** Swaps the open work for an earlier one; the open one takes its place in the list. */
export function openRecentWork(at: number) {
  const chosen = readRecent().find((r) => r.at === at)
  if (!chosen) return
  if (untouchedGuest === null) setAside(capture())
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(readRecent().filter((r) => r.at !== at)))
  } catch {
    /* worst case it stays listed as well */
  }
  untouchedGuest = null
  clearHash()
  apply(chosen.session, "Reopened")
}

function apply(session: Session, label: string) {
  usePlaygroundStore.getState().hydrateDocument(session.text, label)
  useTimelineProjectStore.getState().openProject(session.timeline)
  useTimelineUiStore.getState().setSelectedItem(null)
  usePlaygroundStore.getState().setActiveMode(session.mode)
}

const clearHash = () => history.replaceState(null, "", location.pathname + location.search)

/** Just the work, so looking around in another mode or keeping it as a preset doesn't count as an edit. */
const workOf = ({ text, timeline }: Session) =>
  JSON.stringify([{ ...text, activePresetId: null }, { ...timeline, id: "", name: "" }])

// While a link is open and untouched this holds its contents, and saving waits.
let untouchedGuest: string | null = null
let lastSaved = ""
let warnedAboutImage = false

function save() {
  const session = capture()
  const work = workOf(session)
  if (untouchedGuest !== null) {
    if (work === untouchedGuest) return
    // First edit: from here on it's the visitor's own, so set theirs aside
    untouchedGuest = null
    const mine = readSaved()
    if (mine) setAside(mine)
    clearHash()
  }
  const json = JSON.stringify(session)
  if (json === lastSaved) return
  const chrome = useChromeStore.getState()
  try {
    localStorage.setItem(SESSION_KEY, json)
    chrome.setSaveState("saved")
  } catch {
    try {
      const { backgroundConfig } = session.text
      const lighter = { ...session, text: { ...session.text, backgroundConfig: { ...backgroundConfig, image: null } } }
      localStorage.setItem(SESSION_KEY, JSON.stringify(lighter))
      chrome.setSaveState("saved")
      if (!warnedAboutImage) toast("Everything is saved except your background image, which is too large to keep.")
      warnedAboutImage = true
    } catch {
      chrome.setSaveState("failed")
    }
  }
  lastSaved = json
}

function openShared(doc: SharedDocument) {
  const playground = usePlaygroundStore.getState()
  if (doc.mode === "text") {
    playground.hydrateDocument(doc.text, "Opened from a link")
    playground.setActiveMode("text")
    window.setTimeout(() => getStudioBridge()?.replay(), 120)
  } else {
    useTimelineProjectStore.getState().openProject(doc.timeline)
    useTimelineUiStore.getState().setSelectedItem(null)
    playground.setActiveMode("timeline")
    useTimelineUiStore.getState().requestAutoplay()
  }
  untouchedGuest = workOf(capture())
}

async function openFromHash() {
  try {
    const doc = await decodeLink(location.hash)
    if (!doc) return
    const hadWork = localStorage.getItem(SESSION_KEY) !== null
    openShared(doc)
    if (hadWork) {
      toast("Opened from a link. Your own work is safe.", {
        duration: 10_000,
        action: { label: "Back to mine", onClick: backToMine },
      })
    }
  } catch {
    clearHash()
    toast.error("That link is incomplete or damaged. Ask for it again.")
  }
}

/** Returns to the visitor's own work, whether or not they've edited the opened link. */
export function backToMine() {
  if (untouchedGuest === null) {
    const [latest] = readRecent()
    if (latest) openRecentWork(latest.at)
    return
  }
  const mine = readSaved()
  if (!mine) return
  untouchedGuest = null
  clearHash()
  apply(mine, "Restored your work")
}

/** Restores the last session, opens a link if there is one, and saves from then on. */
export function startSession(): () => void {
  const stopLibrary = watchLibrary()
  const saved = readSaved()
  if (saved) {
    apply(saved, "Restored your work")
    lastSaved = JSON.stringify(capture())
    useChromeStore.getState().setSaveState("saved")
  }
  void openFromHash()

  let timer = 0
  const schedule = () => {
    window.clearTimeout(timer)
    timer = window.setTimeout(save, SAVE_DELAY_MS)
  }
  // Closing the tab inside the delay must not lose the last edit
  const flush = () => {
    window.clearTimeout(timer)
    save()
  }
  const onVisibility = () => { if (document.visibilityState === "hidden") flush() }
  const stopText = usePlaygroundStore.subscribe((s, prev) => {
    if (
      s.text !== prev.text || s.animationConfig !== prev.animationConfig || s.splitTextConfig !== prev.splitTextConfig ||
      s.backgroundConfig !== prev.backgroundConfig || s.activeMode !== prev.activeMode
    ) schedule()
  })
  const stopTimeline = useTimelineProjectStore.subscribe((s, prev) => { if (s.project !== prev.project) schedule() })
  const onHash = () => void openFromHash()
  window.addEventListener("hashchange", onHash)
  window.addEventListener("pagehide", flush)
  document.addEventListener("visibilitychange", onVisibility)
  return () => {
    flush()
    stopText()
    stopTimeline()
    stopLibrary()
    window.removeEventListener("hashchange", onHash)
    window.removeEventListener("pagehide", flush)
    document.removeEventListener("visibilitychange", onVisibility)
  }
}

/** What's on screen now, as something that can leave the editor. */
export function currentDocument(): SharedDocument {
  const { mode, text, timeline } = capture()
  return mode === "text" ? { mode, text } : { mode, timeline }
}

export async function copyShareLink() {
  const doc = currentDocument()
  const link = encodeLink(doc).then((hash) => `${location.origin}/studio${hash}`)
  try {
    // Handing over the promise keeps this inside the click, which Safari insists on
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": link.then((url) => new Blob([url], { type: "text/plain" })) })])
    } else {
      await navigator.clipboard.writeText(await link)
    }
    const dropsImage = doc.mode === "text" && doc.text.backgroundConfig.type === "image"
    toast.success("Link copied", {
      description: dropsImage
        ? "Whoever opens it gets their own editable copy, without your background image."
        : "Whoever opens it gets their own editable copy.",
    })
  } catch {
    history.replaceState(null, "", await link)
    toast("Couldn't reach the clipboard. The link is in your address bar, ready to copy.")
  }
}
