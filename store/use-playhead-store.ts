import { create } from "zustand"

/** Text-mode playhead. Separate from the document store: it changes every frame. */
interface PlayheadState {
  time: number
  setTime: (time: number) => void
}

export const usePlayheadStore = create<PlayheadState>((set) => ({
  time: 0,
  setTime: (time) => set({ time }),
}))
