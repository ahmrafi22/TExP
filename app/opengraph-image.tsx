import { socialImage, socialImageSize } from "@/lib/social-image"

export const size = socialImageSize
export const contentType = "image/png"
export const alt = "TExP, a GSAP text animation studio"

export default function Image() {
  return socialImage("Make text move", "Design it. Take the GSAP code, or a video.")
}
