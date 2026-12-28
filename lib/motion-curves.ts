import type { AnimationConfig } from "@/types/animation"

// The hand-drawn easing every preset shares, so the whole library moves alike.

type Ease = Pick<AnimationConfig, "ease" | "customEase">
const curve = (ease: [number, number, number, number]): Ease => ({ ease: "custom", customEase: { type: "easing", ease } })

/** Leaves fast, lands like it weighs nothing. */
export const GLIDE = curve([0.16, 1, 0.3, 1])
/** Slower to let go: for bigger movements that should feel deliberate. */
export const SETTLE = curve([0.22, 1, 0.36, 1])
/** Gathers speed, then brakes. Wastes no time getting going, for text that starts hidden. */
export const DRAW = curve([0.5, 0, 0.05, 1])
/** Goes a touch too far and corrects itself. */
export const CLICK = curve([0.34, 1.4, 0.64, 1])
/** Hard acceleration and a dead stop. */
export const SNAP = curve([0.85, 0, 0.1, 1])

/** Supporting text: the theme's muted ink. */
export const QUIET = "var(--muted-foreground)"

/** A real spring. 0 settles without overshoot, 0.7 keeps ringing for a while. */
export const spring = (bounce: number): Ease => ({ ease: "custom", customEase: { type: "spring", visualDuration: 0.4, bounce } })
