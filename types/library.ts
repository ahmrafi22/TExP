import type { AnimationConfig, SplitTextConfig } from "@/types/animation"
import type { TimelineProject } from "@/types/timeline"

// Presets the visitor made. They have the same shape as the built-in ones, so
// anything that can apply or preview a preset takes both.

interface Saved {
  id: string // starts with "mine-", so it can never clash with a built-in id
  name: string
  savedAt: number
}

export interface MyEffect extends Saved {
  /** Without customStyles the effect is motion only and leaves the type alone. */
  animationConfig: Omit<AnimationConfig, "customStyles"> & { customStyles?: AnimationConfig["customStyles"] }
  splitTextConfig: SplitTextConfig
}

export interface MySequence extends Saved {
  project: TimelineProject
}

export interface Library {
  effects: MyEffect[]
  sequences: MySequence[]
}

export type LibraryKind = keyof Library
