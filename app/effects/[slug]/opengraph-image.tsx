import { EFFECTS, findEffect } from "@/lib/effects"
import { socialImage, socialImageSize } from "@/lib/social-image"

export const size = socialImageSize
export const contentType = "image/png"
export const alt = "The effect's name, caught mid-animation"
export const generateStaticParams = () => EFFECTS.map(({ slug }) => ({ slug }))

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const effect = findEffect((await params).slug)
  return socialImage(effect?.name ?? "Text effects", "Live demo with React, Vue and JavaScript code")
}
