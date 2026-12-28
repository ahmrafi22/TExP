import type { CSSProperties, ReactNode } from "react"

/*
 * One technical drawing per row of "The details". Each is posed by --d, which
 * runs from 0 to 1 as the row scrolls in (see .art in globals.css). Where that
 * isn't supported, or motion isn't wanted, --d stays at 1: the finished drawing.
 */

/** `left` is where the drawing starts, so its edge lines up with the text below. */
function Art({ left = 13, children }: { left?: number; children: ReactNode }) {
  return <svg viewBox={`${left} 0 348 180`} aria-hidden className="art h-auto w-full max-w-[440px]">{children}</svg>
}

const pose = (style: Record<string, string | number>) => style as CSSProperties
/** Progress of piece i when each starts a little after the last. */
const step = (i: number, late = 0) => `clamp(0, var(--d) * 1.5 - ${(i * 0.3 + late).toFixed(2)}, 1)`

const LETTERS = [
  { char: "m", x: 14, w: 98 },
  { char: "o", x: 116, w: 70 },
  { char: "v", x: 190, w: 68 },
  { char: "e", x: 262, w: 70 },
]

/** Letters coming out from behind a mask one after another, over their own timing. */
function Effects() {
  return (
    <Art>
      <clipPath id="art-mask"><rect x="0" y="30" width="360" height="86" /></clipPath>
      {LETTERS.map(({ char, x, w }) => <rect key={char} x={x} y="30" width={w} height="86" rx="4" className="art-line" strokeDasharray="3 4" />)}
      <g clipPath="url(#art-mask)" className="art-display" fontSize="94" textAnchor="middle">
        {LETTERS.map(({ char, x, w }, i) => (
          <g key={char}>
            <text x={x + w / 2} y="104" className="art-echo" style={pose({ transform: `translateY(calc((1 - ${step(i, 0.16)}) * 90px))` })}>{char}</text>
            <text x={x + w / 2} y="104" fill="currentColor" style={pose({ transform: `translateY(calc((1 - ${step(i)}) * 90px))` })}>{char}</text>
          </g>
        ))}
      </g>
      {LETTERS.map(({ char }, i) => (
        <g key={char} transform={`translate(${14 + i * 48} ${134 + i * 9})`}>
          <rect width="174" height="4" rx="2" className="art-track" />
          <rect width="174" height="4" rx="2" className="art-live" style={pose({ transform: `scaleX(${step(i)})` })} />
        </g>
      ))}
    </Art>
  )
}

const CURVE = "M40 146 C196 146 66 34 312 34"

/** A curve with its handles, a spring behind it, and where each moment lands. */
function Easing() {
  return (
    <Art left={39}>
      <path d="M40 18V146H330" className="art-line" />
      <path d="M40 34H330" className="art-line" strokeDasharray="3 4" />
      <path d="M40 146C70 146 82 12 112 12C136 12 142 46 166 46C190 46 196 28 218 28C240 28 246 37 266 37C286 37 294 34 312 34" className="art-line" strokeWidth="1.5" />
      <path d="M40 146H196M312 34H66" className="art-soft" />
      <path d={CURVE} pathLength={1} className="art-draw" />
      <circle cx="196" cy="146" r="4.5" className="art-knob" />
      <circle cx="66" cy="34" r="4.5" className="art-knob" />
      <circle r="6.5" className="art-live" style={pose({ offsetPath: `path("${CURVE}")`, offsetDistance: "calc(var(--d) * 58%)", transformBox: "view-box", transformOrigin: "0 0" })} />
      <text x="330" y="166" textAnchor="end" className="art-label">time</text>
    </Art>
  )
}

/** Letterforms on their metrics, gaining weight as they arrive. */
function Type() {
  return (
    <Art>
      {[[34, "cap height"], [56, "x-height"], [128, "baseline"]].map(([y, name]) => (
        <g key={name}>
          <path d={`M14 ${y}H346`} className="art-line" strokeDasharray={name === "baseline" ? undefined : "3 4"} />
          <text x="346" y={Number(y) - 6} textAnchor="end" className="art-label">{name}</text>
        </g>
      ))}
      <text x="22" y="128" fontSize="136" fill="currentColor" className="art-display" style={pose({ fontWeight: "calc(200 + var(--d) * 600)", letterSpacing: "calc(-4px + (1 - var(--d)) * 14px)" })}>Ag</text>
      <rect x="236" y="142" width="110" height="4" rx="2" className="art-track" />
      <rect x="236" y="142" width="110" height="4" rx="2" className="art-live" style={pose({ transform: "scaleX(calc(0.1 + var(--d) * 0.68))" })} />
      <text x="236" y="166" className="art-label">weight</text>
    </Art>
  )
}

const CODE = ["gsap.from(split.chars, {", "  y: \"110%\",", "  duration: 1.1,", "  stagger: 0.032,", "})"]

/** The export being written, and the three ways it can start. */
function Code() {
  return (
    <Art>
      <rect x="14" y="14" width="216" height="140" rx="8" className="art-panel" />
      {CODE.map((line, i) => (
        <text key={line} x="30" y={44 + i * 22} xmlSpace="preserve" className="art-code" style={pose({ clipPath: `inset(-4px calc((1 - clamp(0, var(--d) * 5 - ${i}, 1)) * 100%) -4px 0)` })}>{line}</text>
      ))}
      <rect x="48" y="121" width="7" height="14" rx="1" className="art-live" style={pose({ opacity: "clamp(0, var(--d) * 5 - 4, 1)" })} />
      <path d="M230 84H250M250 34V134M250 34H264M250 84H264M250 134H264" className="art-line" />
      <g className="art-icon">
        <path d="M275 28L286 34L275 40Z" />
        <rect x="274" y="75" width="12" height="18" rx="6" /><path d="M280 79V83" />
        <path d="M275 127L286 132L281 134L279 139Z" />
      </g>
      {["load", "scroll", "hover"].map((name, i) => <text key={name} x="298" y={38 + i * 50} className="art-label">{name}</text>)}
    </Art>
  )
}

const FRAMES = [
  { w: 144, h: 81, x: 12, size: 34, label: "16:9" },
  { w: 81, h: 81, x: 172, size: 20, label: "1:1" },
  { w: 81, h: 144, x: 269, size: 20, label: "9:16" },
]

/** The three frame sizes at one scale, dealt out from a single stack. */
function Video() {
  return (
    <Art>
      <pattern id="art-clear" width="12" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 0H6V6H0ZM6 6H12V12H6Z" className="art-check" />
      </pattern>
      {[...FRAMES].reverse().map(({ w, h, x, size, label }) => (
        <g key={label} style={pose({ transform: `translateX(calc((1 - var(--d)) * ${12 - x}px))` })}>
          <rect x={x} y={154 - h} width={w} height={h} rx="5" className="art-panel" />
          {label === "9:16" && <rect x={x + 1} y={155 - h} width={w - 2} height={h - 2} rx="4" fill="url(#art-clear)" />}
          <text x={x + w / 2} y={154 - h / 2 + size * 0.28} textAnchor="middle" fontSize={size} fill="currentColor" className="art-display">move</text>
          <text x={x + w / 2} y="172" textAnchor="middle" className="art-label" style={pose({ opacity: "var(--d)" })}>{label}</text>
        </g>
      ))}
      <rect x="22" y="142" width="124" height="3" rx="1.5" className="art-track" />
      <rect x="22" y="142" width="124" height="3" rx="1.5" className="art-live" style={pose({ transform: "scaleX(calc(var(--d) * 0.7))" })} />
    </Art>
  )
}

/** Presets kept in one browser, and a copy of one leaving as a link. */
function Work() {
  const browser = (x: number, w: number) => (
    <>
      <rect x={x} y="22" width={w} height="136" rx="8" className="art-panel" />
      <path d={`M${x} 44H${x + w}`} className="art-line" />
      {[0, 1, 2].map((i) => <circle key={i} cx={x + 13 + i * 9} cy="33" r="2.5" className="art-track" />)}
    </>
  )
  const card = (x: number, y: number, name: string) => (
    <g key={name}>
      <rect x={x} y={y} width="66" height="42" rx="5" className="art-key" />
      <text x={x + 33} y={y + 26} textAnchor="middle" fontSize="15" fill="currentColor" className="art-display">{name}</text>
    </g>
  )
  return (
    <Art>
      {browser(14, 164)}
      {browser(246, 100)}
      {card(26, 56, "Intro")}
      {card(100, 56, "Title")}
      {card(26, 106, "Outro")}
      {card(100, 106, "Quote")}
      <path d="M178 100H246" className="art-line" strokeDasharray="3 4" />
      <g style={pose({ transform: "translate(calc((1 - var(--d)) * -163px), calc((1 - var(--d)) * 28px))" })}>
        {card(263, 78, "Quote")}
        <circle cx="322" cy="85" r="3" className="art-live" />
      </g>
    </Art>
  )
}

export const DETAIL_ART = { Effects, Easing, Type, Code, Video, "Your work": Work }
