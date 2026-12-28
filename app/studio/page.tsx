import type { Metadata } from "next"
import StudioShell from "@/components/studio-shell"

export const metadata: Metadata = {
  title: "Studio",
  description: "Pick a text effect, shape it by eye, and export it as GSAP code or video.",
  alternates: { canonical: "/studio" },
}

export default function StudioPage() {
  return <StudioShell />
}
