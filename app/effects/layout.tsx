import type { ReactNode } from "react"
import SiteFooter from "@/components/site-footer"
import SiteHeader from "@/components/site-header"

export default function EffectsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-20 pt-10 sm:px-6">{children}</main>
      <SiteFooter />
    </div>
  )
}
