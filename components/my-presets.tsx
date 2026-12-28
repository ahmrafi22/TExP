"use client"

import { useRef, useState, type FormEvent } from "react"
import { Bookmark, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react"
import { EmptyState } from "@/components/panel"
import { Tip } from "@/components/tip"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { deleteMine, findMine, renameMine, saveMine, suggestName } from "@/lib/my-presets"
import { useChromeStore, type PresetDialogRequest } from "@/store/use-chrome-store"
import { MAX_PRESET_NAME, useLibraryStore } from "@/store/use-library-store"
import { useTimelineProjectStore } from "@/store/use-timeline-store"
import type { LibraryKind } from "@/types/library"

export function SavePresetButton({ kind }: { kind: LibraryKind }) {
  const openDialog = useChromeStore((s) => s.setPresetDialog)
  const nothingToSave = useTimelineProjectStore((s) => kind === "sequences" && s.project.items.length === 0)
  return (
    <Tip label={kind === "effects" ? "Keep this effect as your own preset" : "Keep this sequence as your own preset"}>
      <Button variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs" disabled={nothingToSave} onClick={() => openDialog({ kind })}>
        <Plus className="h-3.5! w-3.5!" /> Save current
      </Button>
    </Tip>
  )
}

export function NoPresetsYet({ kind }: { kind: LibraryKind }) {
  return (
    <EmptyState icon={Bookmark} title={kind === "effects" ? "Effects you save show up here" : "Sequences you save show up here"}>
      <SavePresetButton kind={kind} />
    </EmptyState>
  )
}

/** Sits on top of a preset tile. The tile's wrapper must be a relative `group`. */
export function MyPresetMenu({ kind, id, name }: { kind: LibraryKind; id: string; name: string }) {
  const openDialog = useChromeStore((s) => s.setPresetDialog)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Options for ${name}`}
          className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity duration-150 hover:bg-foreground/8 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100 [@media(hover:none)]:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => openDialog({ kind, rename: id })}><Pencil /> Rename</DropdownMenuItem>
        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => deleteMine(kind, id)}><Trash2 /> Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Names a new preset, or renames one. Opened from the panels and the command menu. */
export default function PresetDialog() {
  const request = useChromeStore((s) => s.presetDialog)
  const setRequest = useChromeStore((s) => s.setPresetDialog)
  // Keeps the form on screen while the dialog fades out
  const last = useRef<PresetDialogRequest | null>(null)
  if (request) last.current = request
  return (
    <Dialog open={!!request} onOpenChange={(open) => { if (!open) setRequest(null) }}>
      <DialogContent className="w-[calc(100%-24px)] max-w-sm gap-0 p-5">
        {last.current && <PresetForm request={last.current} onDone={() => setRequest(null)} />}
      </DialogContent>
    </Dialog>
  )
}

function PresetForm({ request: { kind, rename }, onDone }: { request: PresetDialogRequest; onDone: () => void }) {
  const mine = useLibraryStore((s) => s[kind])
  const renaming = mine.find((e) => e.id === rename)
  const [name, setName] = useState(() => renaming?.name ?? suggestName(kind))
  const [keepStyle, setKeepStyle] = useState(() => {
    const own = kind === "effects" && !rename ? useLibraryStore.getState().effects.find((e) => e.name === name) : undefined
    return own ? !!own.animationConfig.customStyles : true
  })

  const sameName = name.trim() ? findMine(kind, name) : undefined
  const clash = sameName && sameName.id !== rename ? sameName : undefined
  const empty = !rename && kind === "sequences" && useTimelineProjectStore.getState().project.items.length === 0
  const blocked = empty || !name.trim() || (!!rename && !!clash)
  const note = empty
    ? "Add a track first, then save."
    : clash && (rename ? "Another preset already has this name." : "You already have this one. Saving replaces it.")

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (blocked) return
    if (rename ? renameMine(kind, rename, name) : saveMine(kind, name, keepStyle)) onDone()
  }

  return (
    <form onSubmit={submit}>
      <DialogTitle>{rename ? "Rename preset" : "Save as your own preset"}</DialogTitle>
      <DialogDescription className="mt-2 pr-6 text-[13px] leading-relaxed">
        {rename
          ? "Only the name changes."
          : kind === "effects"
            ? "Keeps the motion and the way the text splits. Your words and background aren't included."
            : "Keeps every track with its words, look, place and timing."}
      </DialogDescription>
      <label htmlFor="preset-name" className="mt-4 block text-xs font-semibold text-foreground">Name</label>
      <Input
        id="preset-name"
        className="mt-1.5 h-9"
        value={name}
        maxLength={MAX_PRESET_NAME}
        autoComplete="off"
        aria-describedby="preset-name-note"
        onChange={(e) => setName(e.target.value)}
      />
      <p id="preset-name-note" aria-live="polite" className="mt-1.5 min-h-4 text-xs text-muted-foreground">
        {note}
      </p>
      {kind === "effects" && !rename && (
        <label className="mt-2 flex cursor-pointer items-center justify-between gap-4 text-[13px]">
          <span>
            Include the type style
            <span className="block text-xs text-muted-foreground">Font, size, weight, colour and spacing</span>
          </span>
          <Switch checked={keepStyle} onCheckedChange={setKeepStyle} />
        </label>
      )}
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">{rename ? "" : "Kept in this browser only."}</p>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" size="sm" className="h-8 text-xs" onClick={onDone}>Cancel</Button>
          <Button type="submit" size="sm" className="h-8 text-xs" disabled={blocked}>{rename ? "Rename" : clash ? "Replace" : "Save"}</Button>
        </div>
      </div>
    </form>
  )
}
