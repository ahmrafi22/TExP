import type { MetadataRoute } from "next"
import { EFFECTS } from "@/lib/effects"
import { siteUrl } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/studio", "/effects", ...EFFECTS.map((e) => `/effects/${e.slug}`)].map((path) => ({ url: new URL(path, siteUrl).href }))
}
