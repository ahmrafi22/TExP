# TExP — Text Animation Generator

Single-page Next.js 16 (App Router, Turbopack) + React 19 + TypeScript + Tailwind v4 + shadcn/ui playground that previews and exports GSAP text animations. Not a monorepo.

**Design system:** `DESIGN.md` is the single source of truth ("Obsidian Instrument" — obsidian surfaces, Archivo + JetBrains Mono, ONE acid-lime accent meaning live/selected/focused, logo always black/white). Tokens are OKLCH values in `app/globals.css` bridged via `@theme inline`; never hardcode palette hexes or Tailwind color-number classes in feature components.

## Commands

- `npm run dev` — start dev server on `:3000`.
- `npm run build` — production build (`next build`).
- `npm run start` — run built app.
- `npm run lint` — `next lint`. No ESLint config exists in repo; first run will prompt to set one up. `typescript.ignoreBuildErrors: true` is set in `next.config.mjs` (no `eslint` key anymore), so builds pass even with TS errors — always verify with a real typecheck.
- Typecheck: there is **no** `typecheck` script. Run `npx tsc --noEmit` directly; the project does not have one wired into `package.json`.
- Tests: **no test framework** (no jest/vitest/playwright in `package.json`). Don't invent `npm test`.

## Layout

- `app/` — App Router entry. `app/page.tsx` is the landing page (`components/landing/`), `app/studio/page.tsx` is the editor (`components/studio-shell.tsx`). Links made before the move (`/#s=`, `/#p=`, `/#t=`) are sent on to `/studio` by `components/landing/hero.tsx`. `app/layout.tsx` registers ~80 Google Fonts via `next/font/google` (large, slow first build) and wraps in `ThemeProvider` plus `AppChrome` (command menu, shortcuts, toasts).
- `components/` — feature components (animation/background/CSS/split-text controls, `preview-canvas.tsx`, `code-dialog.tsx`, timeline-* components) and shadcn primitives in `components/ui/`.
- `store/use-playground-store.ts` — Zustand store for the Text mode: all app state lives here (text, animation/background/split configs, active tab, framework/language). Defaults exported as `defaultAnimationConfig`, `defaultBackgroundConfig`, `defaultSplitTextConfig`. `isAnimating` lives here too — it is the single source of truth for playback state (PreviewCanvas writes it; Play button / Layers badge read it).
- `store/use-timeline-store.ts` — two stores for Timeline mode: `useTimelineProjectStore` (project data + `revision` counter that triggers GSAP rebuilds) and `useTimelineUiStore` (selection/playhead/zoom).
- `lib/animation-engine.ts` — framework-free GSAP engine shared by both previews and both export paths (`computeTextStyles`, `splitTextIntoElements`, `resetAndPrepareElement`, `buildTweenVars`, `runTextTween`, …). Keep it free of React/store imports.
- `types/animation.ts` — `AnimationConfig`, `BackgroundConfig`, `SplitTextConfig`, `Preset`, `CodeGenerationParams`; `types/timeline.ts` reuses them.
- `lib/presets.ts` — animation presets (`ANIMATION_PRESETS`, `PRESET_CATEGORIES`). The premium text presets and sequences live in `lib/premium-presets.ts` and are listed first in both catalogues. Shared easing (`GLIDE`, `SETTLE`, `spring()`, …) is in `lib/motion-curves.ts`. Preset ids are public URLs and share links: change what a preset does, never its id.
- `app/effects/` — public gallery and one static page per preset and sequence (`lib/effects.ts` is the catalogue and writes the descriptions). `app/sitemap.ts`, `robots.ts`, `manifest.ts` and the `opengraph-image.tsx` files cover search and link previews. Set `NEXT_PUBLIC_SITE_URL` in production.
- `lib/document.ts` — the portable document format: sanitizing, share-link encoding, presets as documents. Store-free, so server pages can use it.
- `lib/session.ts` — autosave, recent work, opening links. The only place that touches `localStorage` for the open document.
- `store/use-library-store.ts` — the visitor's own presets (`types/library.ts`), kept in `localStorage` only: no database, no account. Every write re-reads storage first, so two tabs can't overwrite each other. `lib/my-presets.ts` holds the actions (save, rename, delete, undo) and `components/my-presets.tsx` the UI. Their ids start with `mine-`.
- `lib/scene.ts` — plays a document in any element without React (effect demos, video). `lib/video.ts` draws frames from it and encodes them with `mediabunny`, which loads only when a video is saved.
- `lib/fonts.ts` — list of Google Font keys; mirror of the registrations in `app/layout.tsx`.
- `lib/utils.ts` — `cn()` helper (clsx + tailwind-merge).
- `utils/code-generator.ts` — `generateCode(params)` returns `{ animation, complete }` strings for vanilla/react/vue × js/ts. Consumes the same store state.
- `utils/timeline-builder.ts` / `utils/timeline-code-generator.ts` — layout/validation/GSAP construction and code export for Timeline mode.
- `hooks/` — `use-mobile`, `use-toast` (shadcn boilerplate).
- `public/` — logos and placeholder assets.

## Path aliases

`@/*` → repo root (see `tsconfig.json`). shadcn aliases in `components.json`: `@/components`, `@/components/ui`, `@/lib`, `@/lib/utils`, `@/hooks`.

## Key conventions

- The editor is one client component tree starting at `components/studio-shell.tsx` (`"use client"`). `PreviewCanvas` is the only imperative surface: it forwards a ref with `playAnimation()` and `resetAnimation()`. `studio-shell.tsx` and `preset-selector.tsx` call that ref.
- `PreviewCanvas` reads store slices individually (`usePlaygroundStore((s) => s.x)`) and mirrors the latest values into refs so the imperative `playAnimation`/`resetAnimation` never see stale closures. Playback guard reads `usePlaygroundStore.getState().isAnimating` at call time. Keep that pattern when adding new controls.
- Split-text DOM is generated inside one removable `<span class="split-root" style="display:contents">` wrapper per element; tear it down with `clearSplitElements()` so React-owned plain-text siblings are never destroyed manually.
- The sequencer owns timing in Timeline mode: per-item `animation.delay` is stripped by `buildGsapTimeline` and excluded from `itemCycleDuration`; use positions/offsets instead.
- UI building blocks are shared: `components/panel.tsx`, `segmented.tsx`, `tip.tsx`, `transport.tsx`, `motion-preview.tsx`, and the `well` / `key` / `float-plane` utilities in `globals.css`. Use them instead of new one-off styles; the rules are in `DESIGN.md`.
- `DialTimelineBridge` hands inspector edits to DialKit before trusting anything the dock reports (`adoptedRef`). DialKit keeps its old values otherwise and would silently undo the edit.
- The Text-mode playhead lives in `store/use-playhead-store.ts` because it changes every frame. Never put it in the playground store.
- Share links are untrusted input. Anything new in the document types must be rebuilt in `lib/document.ts` from the defaults, with types and ranges checked; never spread the raw value.
- `sanitizeText` and `sanitizeTimeline` cut long documents by default, which is for links. Pass `NO_LIMITS` for the visitor's own saved work, or a refresh would shorten it.
- The landing page shows the real product: its demos run on `lib/scene.ts`, the presets and the exporter. Take numbers and claims from the code, not from memory.
- Opening a link must never overwrite the visitor's own work: saving waits for the first edit, and their work moves to the recent list first.
- Only Archivo and JetBrains Mono are preloaded in `app/layout.tsx`. Keep `preload: false` on every catalogue font; preloading them all cost 2.4 MB on first load.
- `perspective` and `transformOrigin` must be applied with `gsap.set` before the tween (`buildSetupVars`), never inside it: a "from" tween would animate them and bend the text. The exporters do the same through `setupLines`.
- `splitTextIntoElements` mirrors GSAP's SplitText (`words,chars`, spaces as plain text, `overflow: clip` masks) so preview, export and video match letter for letter. Change them together.
- `lib/fonts.ts` lists the weights each Google font really has; `googleFontsUrl` depends on it, and Google rejects a whole request over one missing weight.
- Timeline tracks are placed by `placementStyles` and typed by `trackTextStyles` (both in `utils/timeline-builder.ts`). Preview, effect pages, video and exports all use them. The font size is a ceiling (`min(size, cqi)`), so the stage must carry `STAGE_CONTAINER`.
- Presets preserve the user's current `customStyles` when applied — only fields a preset explicitly sets are overridden (see `applyPreset` in the store).
- Both exporters (`utils/code-generator.ts`, `utils/timeline-code-generator.ts`) build on `utils/export-helpers.ts`, which takes tween vars and text styles from `lib/animation-engine.ts`. Don't re-declare maps or tween props in the generators; change the engine and both preview and export follow.
- Tailwind v4 via `@tailwindcss/postcss` (`postcss.config.mjs`). Theme tokens are HSL CSS variables in `app/globals.css` (`:root` and `.dark`) bridged through `@theme inline`.

## Things likely to surprise an agent

- README claims "Next.js 14 / React 18" and says `cd gsap-playground` — actual deps are Next 16.x and React 19, and the folder/package is `TExP`/`TEXP`. Update README, not the deps.
- Both `pnpm-lock.yaml` and `package-lock.json` are committed. npm is the documented choice; pick one lockfile and stick with it; mixing install tools causes drift.
- No CI workflows under `.github/`. Only `skills/` (agent skill bundles) live there. No `CLAUDE.md`, `.cursorrules`, or copilot instructions exist yet.
- Dev server hot-reload is slow on first start because `app/layout.tsx` registers ~80 Google Fonts; expect long initial compile.
- Text-mode history coalesces rapid text edits (~600 ms debounce) into a single "Update text" entry; other recorded actions flush the pending entry first to keep ordering.
