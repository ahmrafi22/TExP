export type CustomEaseSpec =
  | { type: "easing"; ease: [number, number, number, number] }
  | { type: "spring"; visualDuration?: number; bounce?: number; stiffness?: number; damping?: number; mass?: number }

export interface AnimationConfig {
  x: number | string
  y: number | string
  scale: number
  rotation: number
  rotationX: number
  rotationY: number
  skewX: number
  skewY: number
  opacity: number
  /** Viewing distance for 3D rotation in px. Smaller is more dramatic, 0 is flat. */
  perspective: number
  /** The point each piece turns, scales and skews around, as a CSS transform-origin. */
  transformOrigin: string
  duration: number
  delay: number
  ease: string
  /** Curve data for the "custom" ease mode (DialKit TransitionControl). */
  customEase?: CustomEaseSpec
  tweenType: "from" | "to" | "fromTo"
  stagger: number
  repeat: number
  yoyo: boolean
  filter: {
    type: "blur" | "brightness" | "contrast" | "saturate"
    value: number
  }
  // FromTo specific properties
  fromValues?: {
    x?: number | string
    y?: number | string
    scale?: number
    rotation?: number
    rotationX?: number
    rotationY?: number
    skewX?: number
    skewY?: number
    opacity?: number
    filter?: {
      type: "blur" | "brightness" | "contrast" | "saturate"
      value: number
    }
  }
  customStyles: {
    fontSize: string
    fontFamily: string
    fontWeight: string
    letterSpacing: string
    background: string
    color: string
    textDecoration: string
    textTransform: string
    lineHeight: string
    overflowHidden: boolean
    containerOverflow: boolean
  }
}

export interface BackgroundConfig {
  type: "solid" | "gradient" | "image"
  color: string
  gradient: {
    type: "linear" | "radial"
    colors: string[]
    direction: string
  }
  image: string | null
}

export interface SplitTextConfig {
  enabled: boolean
  type: "chars" | "words" | "lines"
  stagger: number
  staggerFrom: "start" | "center" | "end" | "random" | "edges"
  /** Hides each piece behind its own edge, so it slides out from nowhere. */
  mask: boolean
  /** How far apart neighbouring pieces start, in em. Negative piles them on the centre. */
  spread: number
}

export type StaggerFrom = SplitTextConfig["staggerFrom"]

export interface Preset {
  id: string
  name: string
  description: string
  category: "premium" | "entrance" | "emphasis" | "3d" | "text" | "creative"
  animationConfig: Omit<Partial<AnimationConfig>, 'customStyles'> & {
    customStyles?: Partial<AnimationConfig['customStyles']>
  }
  splitTextConfig: Partial<SplitTextConfig>
}

export interface CodeGenerationParams {
  text: string
  animationConfig: AnimationConfig
  backgroundConfig: BackgroundConfig
  splitTextConfig: SplitTextConfig
  framework: "vanilla" | "react" | "vue"
  language: "js" | "ts"
  playback?: PlaybackOptions
}

/** How exported code behaves on a real page. The canvas always just plays. */
export interface PlaybackOptions {
  trigger: "load" | "scroll" | "hover"
  /** Skip the animation for visitors whose system asks for less motion. */
  reducedMotion: boolean
}

export interface HistoryEntry {
  id: string
  timestamp: number
  /** What changed, e.g. "Duration" or "Elastic Pop". */
  label: string
  /** The value move, e.g. "1s → 2.4s". Empty for checkpoints. */
  detail?: string
  /** Fields touched by this step. Matching drags rewrite the step instead of stacking. */
  coalesceKey?: string
  /** Preset highlighted at this step, so undo and redo keep the list in sync. */
  presetId?: string | null
  state: {
    text: string
    animationConfig: AnimationConfig
    backgroundConfig: BackgroundConfig
    splitTextConfig: SplitTextConfig
  }
}

