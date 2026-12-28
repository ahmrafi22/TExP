import type { AnimationConfig, BackgroundConfig, Preset, SplitTextConfig } from "@/types/animation"

export const defaultPreviewText = "hello world"

export const defaultAnimationConfig: AnimationConfig = {
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  rotationX: 0,
  rotationY: 0,
  skewX: 0,
  skewY: 0,
  opacity: 1,
  perspective: 0,
  transformOrigin: "50% 50%",
  duration: 1,
  delay: 0,
  ease: "power1.out",
  customEase: { type: "easing", ease: [0.25, 0.1, 0.25, 1] },
  tweenType: "to",
  stagger: 0,
  repeat: 0,
  yoyo: false,
  filter: { type: "blur", value: 0 },
  fromValues: {
    x: 0,
    y: 0,
    scale: 1,
    rotation: 0,
    rotationX: 0,
    rotationY: 0,
    skewX: 0,
    skewY: 0,
    opacity: 1,
    filter: { type: "blur", value: 0 },
  },
  customStyles: {
    fontSize: "4xl",
    fontFamily: "inherit",
    fontWeight: "bold",
    letterSpacing: "normal",
    background: "transparent",
    color: "inherit",
    textDecoration: "none",
    textTransform: "none",
    lineHeight: "normal",
    overflowHidden: false,
    containerOverflow: false,
  },
}

export const defaultBackgroundConfig: BackgroundConfig = {
  type: "solid",
  color: "auto",
  gradient: {
    type: "linear",
    colors: ["#667eea", "#764ba2"],
    direction: "to right",
  },
  image: null,
}

export const defaultSplitTextConfig: SplitTextConfig = {
  enabled: false,
  type: "chars",
  stagger: 0.1,
  staggerFrom: "start",
  mask: false,
  spread: 0,
}

/** A preset in full: defaults filled in, the current type styles kept unless the preset sets its own. */
export function resolvePreset(
  preset: Pick<Preset, "animationConfig" | "splitTextConfig">,
  customStyles: AnimationConfig["customStyles"] = defaultAnimationConfig.customStyles,
): { animationConfig: AnimationConfig; splitTextConfig: SplitTextConfig } {
  const config = structuredClone(preset.animationConfig)
  return {
    animationConfig: {
      ...structuredClone(defaultAnimationConfig),
      ...config,
      customStyles: { ...customStyles, ...config.customStyles },
    },
    splitTextConfig: { ...defaultSplitTextConfig, ...preset.splitTextConfig, enabled: preset.splitTextConfig.enabled ?? false },
  }
}
