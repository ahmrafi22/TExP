import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TExP: GSAP text animation studio",
    short_name: "TExP",
    description: "Design text animations, then export them as code or video.",
    start_url: "/studio",
    display: "standalone",
    background_color: "#0b0d10",
    theme_color: "#0b0d10",
    icons: [{ src: "/TEXP.svg", sizes: "any", type: "image/svg+xml" }],
  }
}
