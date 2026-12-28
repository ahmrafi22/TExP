import type { ReactNode } from "react"
import type { Metadata } from "next"
import SiteFooter from "@/components/site-footer"
import SiteHeader from "@/components/site-header"
import Closing from "@/components/landing/closing"
import CodeDemo, { type CodeSamples } from "@/components/landing/code-demo"
import CurveDemo from "@/components/landing/curve-demo"
import { DETAIL_ART } from "@/components/landing/details-art"
import EffectWall from "@/components/landing/effect-wall"
import Hero from "@/components/landing/hero"
import LitGrid from "@/components/landing/lit-grid"
import LiveStudio from "@/components/landing/live-studio"
import SequenceDemo from "@/components/landing/sequence-demo"
import { CalmDemo, FramesDemo, KeysDemo, LinkDemo, MineDemo } from "@/components/landing/small-demos"
import { documentFromPreset } from "@/lib/document"
import { EFFECTS } from "@/lib/effects"
import { googleFonts } from "@/lib/fonts"
import { ANIMATION_PRESETS } from "@/lib/presets"
import { siteUrl } from "@/lib/site"
import { TIMELINE_PRESETS } from "@/lib/timeline-presets"
import { cn } from "@/lib/utils"
import { generateCode } from "@/utils/code-generator"

export const metadata: Metadata = {
  title: { absolute: "TExP: design GSAP text animations, export the code" },
  alternates: { canonical: "/" },
}

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "TExP",
  url: siteUrl,
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  description: "Design text animations visually, then export them as GSAP code or video.",
}

const sample = (framework: keyof CodeSamples) =>
  generateCode({ ...documentFromPreset("page-turn", "Make it move")!, framework, language: framework === "react" ? "ts" : "js", playback: { trigger: "scroll", reducedMotion: true } }).complete
const samples: CodeSamples = { react: sample("react"), vue: sample("vue"), vanilla: sample("vanilla") }

const DETAILS: { name: keyof typeof DETAIL_ART; facts: string[] }[] = [
  { name: "Effects", facts: [`${ANIMATION_PRESETS.length} for a single line, ${TIMELINE_PRESETS.length} for whole title sequences`, "Move by letter, word or line, from any end, the centre or at random", "Masks, blur, skew, scale and 3D turns with real perspective"] },
  { name: "Easing", facts: ["GSAP’s own eases, from power1 to elastic and bounce", "Your own curve, drawn by hand", "Springs with adjustable bounce"] },
  { name: "Type", facts: [`${googleFonts.length} Google fonts, with the import written for you`, "Size, weight, spacing, colour, case and line height"] },
  { name: "Code", facts: ["React, Vue or plain JavaScript, in JS or TypeScript", "Plays on load or on scroll, and single lines on hover too", "Plain GSAP, with nothing from TExP inside"] },
  { name: "Video", facts: ["1920 × 1080, 1080 × 1080 or 1080 × 1920", "30 or 60 frames a second", "MP4, or WebM with a see-through background"] },
  { name: "Your work", facts: ["Saved in your browser as you go", "Your own presets beside the built-in ones", "Share links that carry the whole animation"] },
]

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
      <SiteHeader />
      <main className="flex-1">
        <Hero effectCount={EFFECTS.length} />
        <LiveStudio />

        <section id="inside" aria-labelledby="inside-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-32 sm:px-6 sm:pt-44">
          <div className="grid gap-4 md:grid-cols-[1.3fr_1fr] md:items-end">
            <h2 id="inside-title" className="text-balance text-[clamp(2.1rem,5vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em]">Everything in the box works. Try it.</h2>
            <p className="max-w-[44ch] text-pretty text-[15px] leading-relaxed text-muted-foreground">These aren&apos;t pictures. Hover the effects, drag the curve, scrub the timeline and copy the code.</p>
          </div>

          <LitGrid className="mt-10 grid gap-3 sm:grid-cols-2 lg:auto-rows-[332px] lg:grid-cols-6">
            <Tile className="min-h-[520px] sm:col-span-2 lg:col-span-4 lg:row-span-2 lg:min-h-0" title={`${ANIMATION_PRESETS.length} effects that show themselves`} demo={<EffectWall />}>
              Letters come out from behind masks, swing on hinges and settle like real objects. Hover a name to see it move, or open it for the code.
            </Tile>
            <Tile className="min-h-[380px] lg:col-span-2 lg:min-h-0" title="Draw the easing" demo={<CurveDemo />}>
              Drag a handle. Wide gaps are fast, tight ones are slow.
            </Tile>
            <Tile className="min-h-[320px] lg:col-span-2 lg:min-h-0" title="Kind to every visitor" demo={<CalmDemo />}>
              Exported code can skip the motion for people whose system asks for less of it.
            </Tile>

            <Tile className="min-h-[460px] sm:col-span-2 sm:min-h-[340px] lg:col-span-4 lg:min-h-0" title="Whole title sequences, on one timeline" demo={<SequenceDemo />}>
              Give every line its own words, type, place and start. Begin with one of {TIMELINE_PRESETS.length} finished sequences and drag the lanes to scrub.
            </Tile>
            <Tile className="min-h-[520px] sm:col-span-2 lg:col-span-2 lg:row-span-2 lg:min-h-0" title="Code you’d have written" demo={<CodeDemo samples={samples} />}>
              Readable GSAP for React, Vue or plain JavaScript, in JS or TypeScript. Choose whether it plays on load, on scroll or on hover.
            </Tile>
            <Tile className="min-h-[320px] lg:col-span-2 lg:min-h-0" title="Or take the video" demo={<FramesDemo />}>
              MP4 at up to 60 frames a second, in wide, square or tall. WebM keeps the background see-through.
            </Tile>
            <Tile className="min-h-[320px] lg:col-span-2 lg:min-h-0" title="Send it as a link" demo={<LinkDemo />}>
              The animation travels inside the address itself. Whoever opens it gets their own copy to edit.
            </Tile>

            <Tile className="min-h-[320px] lg:col-span-3 lg:min-h-0" title="Keep the ones you like" demo={<MineDemo />}>
              Save any effect or sequence as your own preset. They sit above the built-in ones and stay in your browser.
            </Tile>
            <Tile className="min-h-[340px] lg:col-span-3 lg:min-h-0" title="Fast under your fingers" demo={<KeysDemo />}>
              Play, undo, duplicate and search without leaving the keyboard. Press a key and see.
            </Tile>
          </LitGrid>
        </section>

        <section id="details" aria-labelledby="details-title" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-32 sm:px-6 sm:py-44">
          <h2 id="details-title" className="text-[clamp(2.1rem,5vw,3.5rem)] font-bold leading-[1.02] tracking-[-0.04em]">The details</h2>
          <dl className="mt-10 grid gap-x-16 lg:grid-cols-2">
            {DETAILS.map(({ name, facts }) => {
              const Drawing = DETAIL_ART[name]
              return (
                <div key={name} className="flex flex-col border-t border-border pb-14 pt-8">
                  <dt>
                    <Drawing />
                    <span className="mt-6 block text-xl font-semibold tracking-tight">{name}</span>
                  </dt>
                  <dd className="mt-2.5">
                    <ul className="flex flex-col gap-1.5 text-[15px] leading-relaxed text-muted-foreground">
                      {facts.map((fact) => <li key={fact}>{fact}</li>)}
                    </ul>
                  </dd>
                </div>
              )
            })}
          </dl>
        </section>

        <Closing />
      </main>
      <SiteFooter />
    </div>
  )
}

function Tile({ title, demo, className, children }: { title: string; demo: ReactNode; className?: string; children: ReactNode }) {
  return (
    <article className={cn("lit settle relative flex flex-col overflow-hidden rounded-xl bg-card shadow-[0_0_0_1px_var(--border)]", className)}>
      <div className="relative min-h-0 flex-1">{demo}</div>
      <div className="relative shrink-0 p-5">
        <h3 className="text-[17px] font-semibold tracking-tight">{title}</h3>
        <p className="mt-1.5 max-w-[62ch] text-pretty text-[13.5px] leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </article>
  )
}
