import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import EffectWorkbench from "@/components/effect-workbench"
import { EFFECTS, describeEffect, effectDocument, effectFacts, findEffect } from "@/lib/effects"

export const dynamicParams = false
export const generateStaticParams = () => EFFECTS.map(({ slug }) => ({ slug }))

interface Props {
  params: Promise<{ slug: string }>
}

const heading = (name: string, kind: "text" | "sequence") => (kind === "text" ? `${name} text animation` : `${name} title sequence`)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const effect = findEffect((await params).slug)
  if (!effect) return {}
  const title = `${heading(effect.name, effect.kind)} in GSAP`
  const description = `${effect.description}. ${describeEffect(effectDocument(effect))}`.slice(0, 300)
  return {
    title,
    description,
    alternates: { canonical: `/effects/${effect.slug}` },
    openGraph: { type: "article", title, description, url: `/effects/${effect.slug}` },
    twitter: { card: "summary_large_image", title, description },
  }
}

export default async function EffectPage({ params }: Props) {
  const effect = findEffect((await params).slug)
  if (!effect) notFound()
  const doc = effectDocument(effect)
  const related = EFFECTS.filter((e) => e.kind === effect.kind && e.slug !== effect.slug)
    .sort((a, b) => Number(b.category === effect.category) - Number(a.category === effect.category))
    .slice(0, 6)

  return (
    <>
      <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
        <Link href="/effects" className="hover:text-foreground">Effects</Link>
        <span aria-hidden className="mx-2">/</span>
        {effect.category}
      </nav>
      <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{heading(effect.name, effect.kind)}</h1>
      <p className="mt-3 max-w-[65ch] text-[15px] leading-relaxed text-muted-foreground">{describeEffect(doc)}</p>
      <dl className="mb-8 mt-5 flex flex-wrap gap-x-8 gap-y-3">
        {effectFacts(doc).map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-0.5 font-mono text-[13px] text-foreground tnum">{value}</dd>
          </div>
        ))}
      </dl>

      <EffectWorkbench key={effect.slug} doc={doc} name={effect.name} studioHref={effect.studioHref} />

      <section aria-labelledby="more" className="mt-14 border-t border-border pt-8">
        <h2 id="more" className="mb-4 text-lg font-semibold">More like this</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((e) => (
            <li key={e.slug}>
              <Link href={`/effects/${e.slug}`} className="key block rounded-lg px-4 py-3">
                <span className="block text-[13px] font-semibold text-foreground">{e.name}</span>
                <span className="mt-0.5 block truncate text-xs text-muted-foreground">{e.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
