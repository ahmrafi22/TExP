"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/tip"
import { useChromeStore } from "@/store/use-chrome-store"

const GROUPS = [
  {
    title: "Everywhere",
    items: [
      [["Space"], "Play or pause"],
      [["Ctrl", "Z"], "Undo"],
      [["Ctrl", "Y"], "Redo"],
      [["Ctrl", "K"], "Search presets and commands"],
      [["?"], "Show these shortcuts"],
    ],
  },
  {
    title: "Timeline",
    items: [
      [["Ctrl", "D"], "Duplicate the selected track"],
      [["Del"], "Delete the selected track"],
    ],
  },
] as const

export default function ShortcutsDialog() {
  const open = useChromeStore((state) => state.shortcutsOpen)
  const setOpen = useChromeStore((state) => state.setShortcutsOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent aria-describedby={undefined} className="w-[calc(100%-24px)] max-w-sm">
        <DialogHeader className="text-left">
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        {GROUPS.map((group) => (
          <section key={group.title}>
            <h3 className="mb-1 text-xs text-muted-foreground">{group.title}</h3>
            <ul>
              {group.items.map(([keys, action]) => (
                <li key={action} className="flex h-9 items-center justify-between gap-4 text-[13px] text-foreground">
                  {action}
                  <span className="flex gap-1">{keys.map((key) => <Kbd key={key}>{key}</Kbd>)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  )
}
