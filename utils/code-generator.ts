// Exports the Text-mode animation as runnable GSAP code (vanilla/react/vue × js/ts).
// Tween vars and styles come from the preview engine via utils/export-helpers.

import type { CodeGenerationParams } from "@/types/animation"
import {
  blockComment,
  cssRule,
  escapeHtml,
  exportStageStyles,
  exportTextStyles,
  fontLines,
  gsapImportLines,
  hookLines,
  indentLines,
  jsxStyle,
  jsxText,
  PLAY_ON_LOAD,
  respectReducedMotion,
  setupLines,
  splitTextCall,
  tweenCallLines,
  vueStyle,
  vueText,
  type StyleMap,
} from "@/utils/export-helpers"

export function generateCode(params: CodeGenerationParams) {
  return {
    animation: generateAnimationCode(params),
    complete: generateCompleteCode(params),
  }
}

const ELEMENT: Record<CodeGenerationParams["framework"], string> = {
  vanilla: "textElement",
  react: "textRef.current",
  vue: "textRef.value",
}

function importLines({ framework, splitTextConfig, animationConfig, playback = PLAY_ON_LOAD }: CodeGenerationParams): string[] {
  return gsapImportLines(framework, {
    split: splitTextConfig.enabled,
    customEase: animationConfig.ease === "custom",
    scroll: playback.trigger === "scroll",
  })
}

function animationBody({ framework, animationConfig, splitTextConfig, playback = PLAY_ON_LOAD }: CodeGenerationParams): string[] {
  const element = framework === "vanilla" ? "textElement" : "element"
  const { trigger } = playback
  const lines: string[] = []
  let target = element
  if (splitTextConfig.enabled) {
    lines.push(`const split = ${splitTextCall(element, splitTextConfig)};`, "")
    target = `split.${splitTextConfig.type}`
  }

  const setup = setupLines(target, animationConfig)
  if (setup.length > 0) lines.push(...setup, "")

  const tween = tweenCallLines({
    caller: "gsap",
    target,
    config: animationConfig,
    split: splitTextConfig,
    extraVars:
      trigger === "scroll" ? [`  scrollTrigger: { trigger: ${element}, start: "top 85%" },`]
      : trigger === "hover" ? [`  paused: true,`]
      : [],
  })

  if (trigger === "hover") {
    lines.push(`const tween = ${tween[0]}`, ...tween.slice(1))
    // An entrance starts hidden, so until the pointer arrives show where it ends
    if (animationConfig.tweenType !== "to") lines.push(`tween.progress(1);`)
    lines.push("", `const play = () => { if (!tween.isActive()) tween.restart(); };`, `${element}.addEventListener("mouseenter", play);`)
    if (framework !== "vanilla") lines.push(`return () => ${element}.removeEventListener("mouseenter", play);`)
  } else {
    lines.push(...tween)
  }

  return [
    ...(framework === "vanilla" ? [] : [`const element = ${ELEMENT[framework]};`]),
    `if (!${element}) return;`,
    "",
    ...respectReducedMotion(lines, playback),
  ]
}

function refLine({ framework, language }: CodeGenerationParams): string {
  const isTS = language === "ts"
  return framework === "react"
    ? `const textRef = useRef${isTS ? "<HTMLDivElement>" : ""}(null);`
    : `const textRef = ref${isTS ? "<HTMLElement | null>" : ""}(null);`
}

function componentLines(params: CodeGenerationParams): string[] {
  if (params.framework === "vanilla") return []
  return [refLine(params), "", ...hookLines(params.framework, params.language === "ts", animationBody(params))]
}

function generateAnimationCode(params: CodeGenerationParams): string {
  if (params.framework === "vanilla") {
    return [
      ...importLines(params),
      "",
      `const textElement = document.querySelector(".animated-text");`,
      "",
      `function playTextAnimation() {`,
      indentLines(animationBody(params), "  "),
      `}`,
      "",
      `playTextAnimation();`,
    ].join("\n") + "\n"
  }
  const frameworkImport = params.framework === "react"
    ? `import { useRef } from "react";`
    : `import { onMounted, onUnmounted, ref } from "vue";`
  return [
    frameworkImport,
    ...importLines(params),
    "",
    ...componentLines(params),
  ].join("\n") + "\n"
}

// Clips on a still wrapper, like the preview — clipping the animated element
// itself would move the mask along with the text.
const CLIP_STYLES: StyleMap = {
  display: "flow-root",
  width: "fit-content",
  overflow: "hidden",
}

/** Text, optionally inside a clip, optionally on a stage with the artboard's background. */
function layers(params: CodeGenerationParams): { name: string; styles: StyleMap }[] {
  const { customStyles } = params.animationConfig
  const stage = exportStageStyles(params.backgroundConfig)
  return [
    ...(stage ? [{ name: "text-stage", styles: stage }] : []),
    ...(customStyles.overflowHidden || customStyles.containerOverflow ? [{ name: "text-container", styles: CLIP_STYLES }] : []),
  ]
}

function generateCompleteCode(params: CodeGenerationParams): string {
  const { framework, language, text, animationConfig } = params
  const styles = exportTextStyles(animationConfig.customStyles)
  const wrappers = layers(params)
  const fonts = fontLines([animationConfig.customStyles], framework === "vue" ? "html" : "js")
  const pad = (depth: number) => "  ".repeat(depth)

  if (framework === "vanilla") {
    const html = [
      ...wrappers.map((w, i) => `${pad(i)}<div class="${w.name}">`),
      `${pad(wrappers.length)}<div class="animated-text">${escapeHtml(text)}</div>`,
      ...wrappers.map((_, i) => `${pad(wrappers.length - 1 - i)}</div>`),
    ]
    const css = [...wrappers.map((w) => cssRule(`.${w.name}`, w.styles)), cssRule(".animated-text", styles)]
    return [
      ...fonts,
      generateAnimationCode(params),
      blockComment("HTML", html.join("\n")),
      "",
      blockComment("CSS", css.join("\n\n")),
    ].join("\n") + "\n"
  }

  if (framework === "react") {
    const inner = pad(2 + wrappers.length)
    return [
      ...fonts,
      `import { useRef } from "react";`,
      ...importLines(params),
      "",
      `export default function AnimatedText() {`,
      indentLines(componentLines(params), "  "),
      "",
      `  return (`,
      ...wrappers.map((w, i) => `${pad(2 + i)}<div className="${w.name}" style={${jsxStyle(w.styles, pad(2 + i))}}>`),
      `${inner}<div`,
      `${inner}  ref={textRef}`,
      `${inner}  className="animated-text"`,
      `${inner}  style={${jsxStyle(styles, `${inner}  `)}}`,
      `${inner}>`,
      `${inner}  ${jsxText(text)}`,
      `${inner}</div>`,
      ...wrappers.map((_, i) => `${pad(1 + wrappers.length - i)}</div>`),
      `  );`,
      `}`,
    ].join("\n") + "\n"
  }

  return [
    ...fonts,
    `<template>`,
    ...wrappers.map((w, i) => `${pad(1 + i)}<div class="${w.name}" :style="${vueStyle(w.styles)}">`),
    `${pad(1 + wrappers.length)}<div ref="textRef" class="animated-text" :style="${vueStyle(styles)}">${vueText(text)}</div>`,
    ...wrappers.map((_, i) => `${pad(wrappers.length - i)}</div>`),
    `</template>`,
    "",
    `<script${language === "ts" ? ' lang="ts"' : ""}>`,
    `import { defineComponent, onMounted, onUnmounted, ref } from "vue";`,
    ...importLines(params),
    "",
    `export default defineComponent({`,
    `  name: "AnimatedText",`,
    `  setup() {`,
    indentLines(componentLines(params), "    "),
    "",
    `    return { textRef };`,
    `  },`,
    `});`,
    `</script>`,
  ].join("\n") + "\n"
}
