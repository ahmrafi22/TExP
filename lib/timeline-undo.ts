import { toast } from "sonner"
import { useTimelineProjectStore, useTimelineUiStore } from "@/store/use-timeline-store"

/** Runs a change that throws work away and offers it back right where it happened. */
export function withTimelineUndo(message: string, change: () => void) {
  const before = useTimelineProjectStore.getState().project
  const selected = useTimelineUiStore.getState().selectedItemId
  change()
  toast(message, {
    action: {
      label: "Undo",
      onClick: () => {
        useTimelineProjectStore.getState().loadProject(before)
        useTimelineUiStore.getState().setSelectedItem(selected)
      },
    },
  })
}

export function removeTrack(id: string) {
  const { project, removeItem } = useTimelineProjectStore.getState()
  const item = project.items.find((i) => i.id === id)
  if (!item) return
  withTimelineUndo(`Removed ${item.label}`, () => {
    removeItem(id)
    const ui = useTimelineUiStore.getState()
    if (ui.selectedItemId === id) ui.setSelectedItem(null)
  })
}
