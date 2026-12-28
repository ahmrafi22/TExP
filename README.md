# TEXP — Text Animation Generator

<div align="center">
  
![TEXP Logo](./public/logo-white.svg)

[![TExP](./film/renders/readme-preview.gif)](./film/renders/texp-launch-film-1080p60.mp4)

### Built With

[![Tech Stack](https://go-skill-icons.vercel.app/api/icons?i=react,nextjs,typescript,tailwindcss,shadcn,gsap&perline=6)](https://skillicons.dev)

</div>

---

## About the Project

**TExP** is a modern, high-precision text animation playground that empowers designers and developers to create production-ready GSAP animations without writing boilerplate code. Built on the **Obsidian Instrument** design language with an acid-lime accent system, craft pixel-perfect text animations in seconds.

**Key Highlights:**
- **Real-Time Canvas Preview:** Instant GSAP engine playback with deterministic resets.
- **46 Built-In Motion Presets:** Masked reveals, 3D in real perspective, springs and hand-drawn easing throughout, including a premium set of 19.
- **22 Title Sequences:** Complete multi-line compositions, from film openings to product reveals.
- **Fine-Grain Curve Editor:** Visual cubic-bezier and preset easing curve editor with live handle manipulation.
- **Split-Text Engine:** Split text into chars, words, or lines with stagger, directional flow, and 3D transforms.
- **Multi-Track Sequencer:** Full timeline mode with layer sequencing, playhead scrubbing, and keyframe inspection.
- **71 Curated Google Fonts:** Real-time font loading and typographic pairing.
- **1-Click Production Code Export:** Clean, framework-idiomatic code output for Vanilla JS, React, and Vue in both JavaScript and TypeScript.

---

## Features

### Animation Engine
- **Tween Types:** `to`, `from`, `fromTo` GSAP tweens.
- **Easing System:** Full GSAP easing suite plus interactive cubic-bezier curve editor.
- **Transform Controls:** 3D rotations (`rotateX`, `rotateY`, `rotateZ`) with real perspective and a movable pivot, scale, skew, x/y offsets, opacity, blur filter.
- **Timing Mechanics:** Precise duration, delay, repeat, yoyo, and character stagger controls.

### Split-Text Engine
- Split typography by **characters**, **words**, or **lines**.
- Customizable stagger delays and origin directions (start, center, end, edges, random).
- Masks per letter, word or line, so text slides out from behind an unseen edge.
- Spread, which draws wide-set letters together like film credits.
- Clean DOM generation via non-destructive wrappers.

### Timeline Mode
- Multi-track timeline sequencing.
- Save your own effects and sequences as presets. They are kept in your browser, with no account and no database.
- Visual track items with draggable timing and offsets.
- Align tracks to their left edge, centre or right edge, for layouts such as lower thirds.
- Type scales down with narrow screens, so a sequence holds together on a phone.
- Real-time playhead scrubber and loop preview.

### Export Options
- Generates clean, zero-bloat code directly usable in production apps.
- Target frameworks: **Vanilla JS**, **React**, **Vue**.
- Target languages: **TypeScript** and **JavaScript**.
- Plays on load, on scroll or on hover, and can skip the animation for people who prefer less motion.
- Saves a **1080p video** (MP4, or WebM with a transparent background) in wide, square or tall, made on your own device.

### Share and keep
- Work saves itself in your browser, with recent work one search away.
- **Share links** carry the whole animation, so there is nothing to upload and nothing to expire.
- A **landing page** at `/` built from live demos of the product. The studio itself is at `/studio`.
- A public **effects gallery** at `/effects`, with a live demo and code for every preset.

---

## Tech Stack

| Technology | Purpose |
|-----------|---------|
| **Next.js 16 (App Router)** | React application framework |
| **React 19** | Modern UI primitives |
| **TypeScript** | Type-safe architecture |
| **Tailwind CSS v4** | Modern utility-first styling with OKLCH theme tokens |
| **shadcn/ui & Radix UI** | Accessible instrument controls and dialogs |
| **GSAP (GreenSock)** | Industry-standard animation engine |
| **Zustand** | Predictable playground and timeline state management |

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm

### Installation

```bash
# Clone the repository
git clone https://github.com/ahmrafi22/TExP.git

# Navigate to project
cd TExP

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

When you deploy, set `NEXT_PUBLIC_SITE_URL` to your public address so the sitemap and link previews point to the right place.

---

## Usage

1. **Enter Text:** Type any text or headline into the central canvas input.
2. **Select a Preset:** Hover any of the 46 motion presets to see it move, then click to apply it.
3. **Fine-Tune Properties:** Adjust duration, cubic-bezier curves, 3D rotations, and split-text stagger in the inspector panel.
4. **Sequence Tracks:** Switch to *Timeline* mode to arrange multi-line choreographies.
5. **Export:** Click *Export* to copy production-ready GSAP code for your framework, or to save a video.

---

## License

MIT License — see [LICENSE](LICENSE) file for details.

---

<div align="center">

Made with care for the motion design and web engineering community.

[Report an Issue](https://github.com/ahmrafi22/TExP/issues) • [GitHub Repository](https://github.com/ahmrafi22/TExP)

</div>
