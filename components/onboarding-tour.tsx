"use client"

import { useEffect, useRef } from "react"
import { driver } from "driver.js"
import type { DriveStep } from "driver.js"
import "driver.js/dist/driver.css"

const TOUR_KEY = "texp-tour-seen-v1"

/**
 * Returns the step definitions for the first-time tour.
 * Steps whose target element is not in the DOM (e.g. responsive / hidden on
 * small screens) are filtered out at runtime so the tour never breaks.
 */
function buildSteps(): DriveStep[] {
  const all: DriveStep[] = [
    {
      element: "#tour-header",
      popover: {
        title: "TExP",
        side: "bottom",
        align: "start",
      },
    },
    {
      element: "#tour-text-input",
      popover: {
        title: "Text",
        side: "bottom",
      },
    },
    {
      element: "#tour-left-tabs",
      popover: {
        title: "Layers, presets, history",
        side: "right",
      },
    },
    {
      element: "#tour-canvas",
      popover: {
        title: "Artboard",
        side: "bottom",
      },
    },
    {
      element: "#tour-transport",
      popover: {
        title: "Playback",
        side: "top",
      },
    },
    {
      element: "#tour-header-actions",
      popover: {
        title: "Export",
        side: "bottom",
        align: "end",
      },
    },
    {
      element: "#tour-mode",
      popover: {
        title: "Text or timeline",
        side: "bottom",
      },
    },
  ]

  // Filter out steps whose target isn't present in the current layout
  return all.filter(
    (s) => typeof document !== "undefined" && typeof s.element === "string" && document.querySelector(s.element),
  )
}

export function startTour() {
  const d = driver({
    animate: false,
    overlayColor: "oklch(0.148 0.006 260 / 0.75)",
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    stagePadding: 8,
    smoothScroll: true,
    showButtons: ["next", "previous", "close"],
    steps: buildSteps(),
    popoverClass: "driver-tour",
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Done",
    onDestroyed: () => {
      try {
        localStorage.setItem(TOUR_KEY, "1")
      } catch {
        /* private browsing — ignore */
      }
    },
  })
  d.drive()
}

export default function OnboardingTour() {
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    try {
      if (localStorage.getItem(TOUR_KEY)) return
    } catch {
      /* private browsing — always show */
    }
    started.current = true
    // Delay slightly so the DOM is fully painted and positioned
    const timer = setTimeout(() => startTour(), 400)
    return () => clearTimeout(timer)
  }, [])

  return null
}