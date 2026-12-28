"use client";

import { useRef, useEffect, useImperativeHandle, forwardRef, useMemo, useCallback } from "react";
import { gsap } from "gsap";
import { useTheme } from "next-themes";
import {
  allStyleKeys,
  clearSplitElements,
  computeBackgroundStyles,
  computeTextStyles,
  resetAndPrepareElement,
  resolveTargets,
  runTextTween,
  splitTextIntoElements,
} from "@/lib/animation-engine";
import { usePlaygroundStore } from "@/store/use-playground-store";
import { useChromeStore } from "@/store/use-chrome-store";
import { usePlayheadStore } from "@/store/use-playhead-store";
import { itemCycleDuration } from "@/utils/timeline-builder";
import type { AnimationConfig, SplitTextConfig } from "@/types/animation";

export interface PreviewCanvasRef {
  /** Plays, or carries on from wherever the playhead was left. */
  playAnimation: () => void;
  pauseAnimation: () => void;
  /** Back to the resting text, playhead at zero. */
  resetAnimation: () => void;
  /** Plays from the start once pending setting changes have rendered. */
  replay: () => void;
  /** Holds the animation at a moment, in seconds. */
  scrub: (time: number) => void;
}

/** GSAP reports endless repeats as an enormous duration rather than Infinity. */
const ENDLESS = 1e6;
const REPLAY_DELAY_MS = 220;

/** Identity of everything that changes how the text moves. */
function motionKey(config: AnimationConfig, split: SplitTextConfig) {
  return JSON.stringify([{ ...config, customStyles: null }, split]);
}

const PreviewCanvas = forwardRef<PreviewCanvasRef>((_props, ref) => {
  const textRef = useRef<HTMLDivElement>(null);
  // Held so a tween can be stopped even after its split DOM was rebuilt
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const { resolvedTheme } = useTheme();

  // Subscribe to store slices individually to minimize re-renders.
  // isAnimating lives ONLY here (single source of truth) — the Play button,
  // the Layers panel badge and the canvas guard all read the same value.
  const text = usePlaygroundStore((s) => s.text);
  const animationConfig = usePlaygroundStore((s) => s.animationConfig);
  const backgroundConfig = usePlaygroundStore((s) => s.backgroundConfig);
  const splitTextConfig = usePlaygroundStore((s) => s.splitTextConfig);
  const setIsAnimating = usePlaygroundStore((s) => s.setIsAnimating);

  // Use refs to always have latest values for imperative methods (avoids stale closures)
  const animationConfigRef = useRef(animationConfig);
  const splitTextConfigRef = useRef(splitTextConfig);
  const textValueRef = useRef(text);
  animationConfigRef.current = animationConfig;
  splitTextConfigRef.current = splitTextConfig;
  textValueRef.current = text;

  // Build computed styles from config via the shared engine (memoized)
  // Keyed by value: undo hands back equal styles in a new object
  const stylesKey = JSON.stringify(animationConfig.customStyles);
  const computedStyles = useMemo(
    () => computeTextStyles(JSON.parse(stylesKey) as AnimationConfig["customStyles"]),
    [stylesKey]
  );

  // Keep a ref to the latest computedStyles so imperative methods stay fresh
  const computedStylesRef = useRef(computedStyles);
  computedStylesRef.current = computedStyles;

  // Motion last played or deliberately put to rest — auto-replay skips it
  const settledKeyRef = useRef<string | null>(null);
  const settle = () => {
    const s = usePlaygroundStore.getState();
    settledKeyRef.current = motionKey(s.animationConfig, s.splitTextConfig);
  };

  const syncPlayhead = useCallback(() => {
    const tween = tweenRef.current;
    if (!tween) return;
    const cfg = animationConfigRef.current;
    const cycle = itemCycleDuration({
      text: textValueRef.current, duration: cfg.duration, animation: cfg, splitTextConfig: splitTextConfigRef.current,
    });
    const time = tween.totalTime();
    usePlayheadStore.getState().setTime(tween.totalDuration() < ENDLESS ? time : time % cycle);
  }, []);

  // Imperative methods read from refs + fresh store snapshot so they're never stale
  const resetAnimation = useCallback(() => {
    if (!textRef.current) return;
    tweenRef.current?.kill();
    tweenRef.current = null;
    resetAndPrepareElement(textRef.current, computedStylesRef.current, textValueRef.current, splitTextConfigRef.current);
    usePlaygroundStore.getState().setIsAnimating(false);
    usePlayheadStore.getState().setTime(0);
    settle();
  }, []);

  /** Builds the tween from the latest settings. Returns null with nothing to animate. */
  const buildTween = useCallback(() => {
    if (!textRef.current) return null;
    tweenRef.current?.kill();
    tweenRef.current = null;
    settle();

    // Read fresh values from refs
    const cfg = animationConfigRef.current;
    const stc = splitTextConfigRef.current;

    // Reset + styles + split DOM (shared engine)
    resetAndPrepareElement(textRef.current, computedStylesRef.current, textValueRef.current, stc);

    const targets = resolveTargets(textRef.current, stc);
    if (!targets) return null;

    const tween = runTextTween(targets as gsap.TweenTarget, cfg, stc, () => {
      syncPlayhead();
      setIsAnimating(false);
    });
    tween.eventCallback("onUpdate", syncPlayhead);
    tweenRef.current = tween;
    return tween;
  }, [setIsAnimating, syncPlayhead]);

  const playAnimation = useCallback(() => {
    // Guard against double-play using the live store value, not a closure
    if (usePlaygroundStore.getState().isAnimating) return;
    const held = tweenRef.current;
    const tween = held && held.totalProgress() < 1 ? held.play() : buildTween();
    setIsAnimating(!!tween);
  }, [buildTween, setIsAnimating]);

  const pauseAnimation = useCallback(() => {
    tweenRef.current?.pause();
    setIsAnimating(false);
  }, [setIsAnimating]);

  const replay = useCallback(() => {
    // Setting changes rebuild the split DOM in effects; wait for them to land
    window.setTimeout(() => setIsAnimating(!!buildTween()), 50);
  }, [buildTween, setIsAnimating]);

  const scrub = useCallback((time: number) => {
    const tween = tweenRef.current ?? buildTween();
    if (!tween) return;
    setIsAnimating(false);
    tween.pause().totalTime(time);
    syncPlayhead();
  }, [buildTween, setIsAnimating, syncPlayhead]);

  // Leaving Text mode unmounts the canvas — a looping tween would otherwise run
  // on forever and leave the Play button stuck.
  useEffect(() => {
    return () => {
      tweenRef.current?.kill();
      tweenRef.current = null;
      usePlaygroundStore.getState().setIsAnimating(false);
      usePlayheadStore.getState().setTime(0);
    };
  }, []);

  // Stable imperative handle — methods read from refs so they're never stale
  useImperativeHandle(ref, () => ({
    playAnimation, pauseAnimation, resetAnimation, replay, scrub,
  }));

  // Apply inline styles to textRef whenever computedStyles change.
  // Runs BEFORE the split effect below so "lines" mode measures with final styles.
  useEffect(() => {
    if (!textRef.current) return;
    // Clear all style keys first to remove stale values
    for (const key of allStyleKeys) {
      textRef.current.style[key as any] = "";
    }
    // Apply fresh computed styles
    Object.assign(textRef.current.style, computedStyles);
  }, [computedStyles]);

  // Apply text + split — use DOM manipulation only for split, React for normal
  useEffect(() => {
    if (!textRef.current) return;
    if (splitTextConfig.enabled) {
      // For split text, set text content first then split
      textRef.current.textContent = text;
      splitTextIntoElements(textRef.current, splitTextConfig.type, splitTextConfig.mask);
    } else {
      // Tearing down: remove leftover split DOM. React's plain-text node
      // (rendered below) is never touched, so no duplication occurs.
      clearSplitElements(textRef.current);
    }
  }, [text, splitTextConfig, computedStyles]);

  // Fonts download on first use. Lines measured in the fallback font would break
  // in the wrong places, so split again once the real one is in.
  useEffect(() => {
    if (!splitTextConfig.enabled || splitTextConfig.type !== "lines") return;
    let current = true;
    void document.fonts.ready.then(() => {
      if (current && !usePlaygroundStore.getState().isAnimating) resetAnimation();
    });
    return () => { current = false; };
  }, [computedStyles, splitTextConfig.enabled, splitTextConfig.type, resetAnimation]);

  // Auto-replay: tweak a motion setting and see it, without reaching for Play.
  const autoReplay = useChromeStore((s) => s.autoReplay);
  const currentKey = motionKey(animationConfig, splitTextConfig);
  useEffect(() => {
    if (settledKeyRef.current === null) settledKeyRef.current = currentKey; // first render
    if (settledKeyRef.current === currentKey) return;
    if (!autoReplay) {
      // A held or finished tween no longer matches the settings — let it go
      if (tweenRef.current && !usePlaygroundStore.getState().isAnimating) resetAnimation();
      return;
    }
    const timer = window.setTimeout(() => {
      if (settledKeyRef.current !== currentKey) setIsAnimating(!!buildTween());
    }, REPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [currentKey, autoReplay, buildTween, resetAnimation, setIsAnimating]);

  // New text or type rebuilds the letters under a running tween; restart it on
  // the new ones, or drop it if it was only being held.
  useEffect(() => {
    if (!tweenRef.current) return;
    if (!usePlaygroundStore.getState().isAnimating) {
      resetAnimation();
      return;
    }
    const timer = window.setTimeout(() => setIsAnimating(!!buildTween()), REPLAY_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [text, computedStyles, buildTween, resetAnimation, setIsAnimating]);

  const focusTextInput = () => {
    const input = document.getElementById("canvas-text") as HTMLInputElement | null;
    input?.focus();
    input?.select();
  };

  const backgroundStyles = computeBackgroundStyles(backgroundConfig);

  // Read overflow settings as separate subscriptions so toggling overflow
  // doesn't cause textRef or GSAP state to be touched
  const overflowHidden = usePlaygroundStore((s) => s.animationConfig.customStyles.overflowHidden);
  const containerOverflow = usePlaygroundStore((s) => s.animationConfig.customStyles.containerOverflow);

  const isAutoBackground = backgroundStyles === null;

  return (
    <div className="w-full h-full flex flex-col">
      {/* Full-bleed artboard surface — borderless, fills the workspace */}
      <div
        className={`stage relative flex-1 flex items-center justify-center ${
          isAutoBackground
            ? "bg-canvas-bg canvas-grid"
            : ""
        } ${containerOverflow ? "overflow-hidden" : "overflow-visible"}`}
        style={backgroundStyles ?? undefined}
      >
          {!text && (
            <button
              type="button"
              onClick={focusTextInput}
              className="flex cursor-text items-center text-4xl font-bold text-muted-foreground/45"
            >
              Type something
              <span className="caret ml-1.5 h-[1.05em] w-[3px] rounded-full bg-ring" aria-hidden />
            </button>
          )}
          {/* Overflow wrapper — clips animated text when overflowHidden is on */}
          <div
            style={{
              overflow: overflowHidden ? "hidden" : "visible",
            }}
          >
            <div
              ref={textRef}
              onClick={focusTextInput}
              className="cursor-text select-none text-center"
              style={{
                // No will-change here: promoting the text to a GPU layer makes
                // the browser stretch a rasterized bitmap during scale tweens,
                // which renders the glyphs blurry mid-animation.
                color: animationConfig.customStyles.color === "inherit"
                  ? (isAutoBackground ? "var(--canvas-text)" : undefined)
                  : undefined,
                ...computedStyles,
              }}
            >
              {/* Only render text directly when split is NOT enabled */}
              {!splitTextConfig.enabled && text}
            </div>
          </div>
        </div>
      </div>
  );
});

PreviewCanvas.displayName = "PreviewCanvas";

export default PreviewCanvas;
