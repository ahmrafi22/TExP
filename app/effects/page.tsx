import type { Metadata } from "next"
import Link from "next/link"
import EffectCard from "@/components/effect-card"
import SequenceScore from "@/components/sequence-score"
import { EFFECTS } from "@/lib/effects"
import { TIMELINE_PRESETS } from "@/lib/timeline-presets"

const texts = EFFECTS.filter((e) => e.kind === "text")
const sequences = EFFECTS.filter((e) => e.kind === "sequence")
const categories = [...new Set(texts.map((e) => e.category))]

export const metadata: Metadata = {
  title: "GSAP text effects with React, Vue and JavaScript code",
  description: `${texts.length} text animations and ${sequences.length} multi-line sequences built on GSAP. Watch each one, try it with your own words, then copy the code.`,
  alternates: { canonical: "/effects" },
}

export default function EffectsPage() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Text effects</h1>
      <p className="mt-3 max-w-[60ch] text-[15px] leading-relaxed text-muted-foreground">
        Pick one to try it with your own words, copy it for React, Vue or plain JavaScript, or open it in the studio and make it yours.
      </p>

      {categories.map((category) => (
        <section key={category} aria-labelledby={`category-${category}`} className="mt-12">
          <h2 id={`category-${category}`} className="mb-4 text-lg font-semibold">{category}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {texts.filter((e) => e.category === category).map((effect) => <EffectCard key={effect.slug} effect={effect} />)}
          </div>
        </section>
      ))}

      <section aria-labelledby="sequences" className="mt-16 border-t border-border pt-10">
        <h2 id="sequences" className="text-lg font-semibold">Sequences</h2>
        <p className="mb-4 mt-1 text-[13px] text-muted-foreground">Several lines, timed together on one GSAP timeline.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sequences.map((effect, i) => (
            <Link key={effect.slug} href={`/effects/${effect.slug}`} className="key score-host flex flex-col gap-3 rounded-lg p-4">
              <span>
                <span className="block text-[15px] font-semibold text-foreground">{effect.name}</span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{effect.description}</span>
              </span>
              <SequenceScore preset={TIMELINE_PRESETS[i]} className="mt-auto min-h-12" />
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
