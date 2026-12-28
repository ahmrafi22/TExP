"use client"

import { useRef, useCallback, useEffect, useLayoutEffect, useState } from "react"
import { Settings2, Sparkles, Paintbrush, Wand2, History, Layers, Undo2, Redo2, CircleHelp, Search, Share2 } from "lucide-react"
import TexpLogo from "@/components/texp-logo"
import PreviewCanvas, { PreviewCanvasRef } from "@/components/preview-canvas"
import AnimationControls from "@/components/animation-controls"
import SplitTextControls from "@/components/split-text-controls"
import CustomCssControls from "@/components/custom-css-controls"
import BackgroundControls from "@/components/background-controls"
import PresetDialog, { SavePresetButton } from "@/components/my-presets"
import PresetSelector from "@/components/preset-selector"
import TextInput from "@/components/text-input"
import TextTransport, { toastWithUndo } from "@/components/text-transport"
import Link from "next/link"
import CodeDialog from "@/components/code-dialog"
import CommandMenu from "@/components/command-menu"
import ShortcutsDialog from "@/components/shortcuts-dialog"
import TimelineExportDialog from "@/components/timeline-export-dialog"
import ThemeToggle from "@/components/theme-toggle"
import HistoryPanel from "@/components/history-panel"
import LayersPanel from "@/components/layers-panel"
import ModeSwitcher from "@/components/mode-switcher"
import TimelineCreator from "@/components/timeline-creator"
import TimelineMobileWorkspace from "@/components/timeline-mobile-workspace"
import OnboardingTour, { startTour } from "@/components/onboarding-tour"
import RailButton, { Rail } from "@/components/rail-button"
import { PanelHeader } from "@/components/panel"
import { IconButton, Kbd, Tip } from "@/components/tip"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { usePlaygroundStore } from "@/store/use-playground-store"
import { useTimelineProjectStore } from "@/store/use-timeline-store"
import { useChromeStore, type InspectorTab } from "@/store/use-chrome-store"
import { copyShareLink, startSession } from "@/lib/session"
import { setStudioBridge } from "@/lib/studio-bridge"
import { blocksCanvasShortcut } from "@/lib/keyboard"
import { useShallow } from "zustand/react/shallow"

// Restoring before the first paint keeps the default text from flashing past
const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export default function GSAPPlayground() {
  useBrowserLayoutEffect(() => startSession(), [])
  const previewCanvasRef = useRef<PreviewCanvasRef>(null)

  const { activeTab, setActiveTab, sidebarOpen, setSidebarOpen, undoText, redoText, canUndoText, canRedoText, activeMode } = usePlaygroundStore(
    useShallow((s) => ({
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      sidebarOpen: s.sidebarOpen,
      setSidebarOpen: s.setSidebarOpen,
      undoText: s.undo,
      redoText: s.redo,
      canUndoText: s.historyIndex > 0,
      canRedoText: s.historyIndex < s.history.length - 1,
      activeMode: s.activeMode,
    })),
  )
  const sequence = useTimelineProjectStore(
    useShallow((s) => ({ undo: s.undo, redo: s.redo, canUndo: s.past.length > 0, canRedo: s.future.length > 0 })),
  )
  // Each mode keeps its own history; the buttons and shortcuts follow the mode
  const { undo, redo, canUndo, canRedo } = activeMode === "timeline"
    ? sequence
    : { undo: undoText, redo: redoText, canUndo: canUndoText, canRedo: canRedoText }
  const saveState = useChromeStore((s) => s.saveState)
  const resetAllSettings = usePlaygroundStore((s) => s.resetAllSettings)
  const resetAnimationProperties = usePlaygroundStore((s) => s.resetAnimationProperties)

  const inspectorTab = useChromeStore((s) => s.inspectorTab)
  const setInspectorTab = useChromeStore((s) => s.setInspectorTab)
  const setCommandOpen = useChromeStore((s) => s.setCommandOpen)
  const [exportOpen, setExportOpen] = useState(false)

  const resetAll = useCallback(() => {
    resetAllSettings()
    previewCanvasRef.current?.resetAnimation()
    toastWithUndo("Everything reset", () => usePlaygroundStore.getState().undo())
  }, [resetAllSettings])

  const resetMotion = useCallback(() => {
    resetAnimationProperties()
    previewCanvasRef.current?.resetAnimation()
    toastWithUndo("Motion reset", () => usePlaygroundStore.getState().undo())
  }, [resetAnimationProperties])

  // The canvas owns the isAnimating flag (set/cleared around the real tween).
  const togglePlayback = useCallback(() => {
    if (usePlaygroundStore.getState().isAnimating) previewCanvasRef.current?.pauseAnimation()
    else previewCanvasRef.current?.playAnimation()
  }, [])

  useEffect(() => {
    setStudioBridge({
      play: () => previewCanvasRef.current?.playAnimation(),
      replay: () => previewCanvasRef.current?.replay(),
      resetMotion,
      resetAll,
      openExport: () => setExportOpen(true),
    })
    return () => setStudioBridge(null)
  }, [resetAll, resetMotion])

  // Undo / redo for whichever mode is open. Text fields keep their own.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || (activeMode === "timeline" && blocksCanvasShortcut(e.target))) return
      // Shift reports the key as "Z", so compare case-insensitively
      const key = e.key.toLowerCase()
      if (key !== "z" && key !== "y") return
      e.preventDefault()
      if (key === "y" || e.shiftKey) redo()
      else undo()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [undo, redo, activeMode])

  // Space → play / pause (text mode), matching the timeline transport shortcut
  useEffect(() => {
    if (activeMode !== "text") return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || blocksCanvasShortcut(e.target)) return
      e.preventDefault()
      togglePlayback()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [activeMode, togglePlayback])

  const leftPanels = (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="flex min-h-0 w-full flex-1 flex-row">
      <Rail id="tour-left-tabs">
        <RailButton value="presets" label="Presets"><Wand2 /></RailButton>
        <RailButton value="layers" label="Layers"><Layers /></RailButton>
        <RailButton value="history" label="History"><History /></RailButton>
      </Rail>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <TabsContent value="presets" className="m-0 h-full flex-col overflow-hidden data-[state=active]:flex">
          <PanelHeader title="Presets">
            <Link href="/effects" className="mr-1.5 rounded px-1 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground max-sm:hidden">Browse gallery</Link>
            <SavePresetButton kind="effects" />
          </PanelHeader>
          <PresetSelector canvasRef={previewCanvasRef} />
        </TabsContent>
        <TabsContent value="layers" className="m-0 h-full flex-col data-[state=active]:flex">
          <LayersPanel />
        </TabsContent>
        <TabsContent value="history" className="m-0 h-full flex-col data-[state=active]:flex">
          <HistoryPanel />
        </TabsContent>
      </div>
    </Tabs>
  )

  const inspector = (
    <Tabs value={inspectorTab} onValueChange={(v) => setInspectorTab(v as InspectorTab)} className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 border-b border-border px-3 py-1.5">
        <TabsList className="h-9 p-0.5 [&>button]:h-8">
          <TabsTrigger value="motion"><Sparkles /> Motion</TabsTrigger>
          <TabsTrigger value="style"><Paintbrush /> Style</TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="motion" className="custom-scrollbar m-0 flex-1 overflow-y-auto pb-6">
        <AnimationControls />
        <SplitTextControls />
      </TabsContent>
      <TabsContent value="style" className="custom-scrollbar m-0 flex-1 overflow-y-auto pb-6">
        <CustomCssControls />
        <BackgroundControls />
      </TabsContent>
    </Tabs>
  )

  return (
    <div className="flex h-dvh select-none flex-col overflow-hidden bg-background">
      <OnboardingTour />
      <CommandMenu />
      <ShortcutsDialog />
      <PresetDialog />
      <header className="relative z-40 flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4">
        <div id="tour-header" className="flex min-w-0 items-center">
          <h1 className="sr-only">TExP: GSAP text animation studio</h1>
          <Link href="/" aria-label="TExP home" className="rounded-sm">
            <TexpLogo className="h-[22px] w-auto text-foreground" />
          </Link>
          {saveState !== "idle" && (
            <Tip label={saveState === "saved" ? "Kept in this browser. Nothing is uploaded." : "This browser won't store your work. Export or share it before you leave."}>
              <button type="button" className="ml-3 hidden cursor-default text-xs text-muted-foreground sm:block">
                {saveState === "saved" ? "Saved" : "Not saved"}
              </button>
            </Tip>
          )}
        </div>

        {/* Mode switch at the true centre of the header */}
        <div id="tour-mode" className="absolute left-1/2 top-1/2 hidden -translate-x-1/2 -translate-y-1/2 md:block">
          <ModeSwitcher className="w-60" />
        </div>

        <div id="tour-header-actions" className="flex items-center gap-1">
          <div className="mr-1 hidden items-center gap-0.5 border-r border-border pr-2 lg:flex">
            <IconButton label="Undo" keys="Ctrl Z" onClick={undo} disabled={!canUndo}><Undo2 className="h-4 w-4" /></IconButton>
            <IconButton label="Redo" keys="Ctrl Y" onClick={redo} disabled={!canRedo}><Redo2 className="h-4 w-4" /></IconButton>
          </div>
          <button
            type="button"
            onClick={() => setCommandOpen(true)}
            className="well mr-1 hidden h-8 cursor-pointer items-center gap-2 rounded-md pl-2.5 pr-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground xl:flex"
          >
            <Search className="h-3.5 w-3.5" />
            Search
            <Kbd className="ml-3">Ctrl K</Kbd>
          </button>
          <IconButton label="Search" keys="Ctrl K" className="hidden sm:inline-flex xl:hidden" onClick={() => setCommandOpen(true)}>
            <Search className="h-4 w-4" />
          </IconButton>
          <ThemeToggle />
          <IconButton label="Take the tour" className="hidden sm:inline-flex" onClick={() => startTour()}>
            <CircleHelp className="h-4 w-4" />
          </IconButton>
          <Tip label="Copy a link to this animation">
            <Button variant="outline" size="sm" className="ml-2 h-8 gap-1.5 px-3 text-xs max-sm:w-8 max-sm:px-0" aria-label="Share" onClick={() => void copyShareLink()}>
              <Share2 /> <span className="max-sm:hidden">Share</span>
            </Button>
          </Tip>
          <div className="ml-2 flex">
            {activeMode === "text" ? (
              <CodeDialog open={exportOpen} onOpenChange={setExportOpen} />
            ) : (
              <TimelineExportDialog open={exportOpen} onOpenChange={setExportOpen} />
            )}
          </div>

          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="ml-2 h-9 w-9 lg:hidden" aria-label="Open workspace panels">
                <Settings2 className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[92vw] flex-col gap-0 p-0 sm:w-[440px]">
              <SheetHeader className="flex h-14 shrink-0 flex-row items-center space-y-0 border-b border-border px-4 text-left">
                <SheetTitle className="text-sm font-semibold">Workspace</SheetTitle>
              </SheetHeader>
              <div className="px-4 pt-3 md:hidden">
                <ModeSwitcher />
              </div>
              <div className="flex min-h-0 flex-1 flex-col">
                {activeMode === "text" ? (
                  <Tabs defaultValue="inspector" className="flex min-h-0 flex-1 flex-col">
                    <TabsList className="mx-4 mt-3">
                      <TabsTrigger value="library">Panels</TabsTrigger>
                      <TabsTrigger value="inspector">Inspector</TabsTrigger>
                    </TabsList>
                    <TabsContent value="library" className="mt-3 min-h-0 flex-1 overflow-hidden border-t border-border data-[state=active]:flex">
                      {leftPanels}
                    </TabsContent>
                    <TabsContent value="inspector" className="mt-3 min-h-0 flex-1 flex-col overflow-hidden border-t border-border data-[state=active]:flex">
                      {inspector}
                    </TabsContent>
                  </Tabs>
                ) : (
                  <TimelineMobileWorkspace />
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {activeMode === "text" ? (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          <aside aria-label="Panels" className="hidden w-[352px] shrink-0 border-r border-border bg-card lg:flex">{leftPanels}</aside>

          <main id="tour-canvas" className="relative min-h-0 min-w-0 flex-1">
            <div id="tour-text-input" className="absolute left-1/2 top-4 z-20 w-[min(440px,calc(100%-24px))] -translate-x-1/2">
              <TextInput />
            </div>
            <PreviewCanvas ref={previewCanvasRef} />
            <TextTransport canvasRef={previewCanvasRef} onToggle={togglePlayback} onResetMotion={resetMotion} onResetAll={resetAll} />
          </main>

          <aside aria-label="Inspector" className="hidden w-[340px] shrink-0 flex-col border-l border-border bg-card lg:flex">{inspector}</aside>
        </div>
      ) : (
        <TimelineCreator />
      )}
    </div>
  )
}
