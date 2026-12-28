import Link from "next/link"

/** Footer for the public pages around the studio. */
export default function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-xs text-muted-foreground sm:px-6">
        <span>TExP exports plain GSAP code you own and can edit.</span>
        <Link href="/effects" className="ml-auto hover:text-foreground">All effects</Link>
        <Link href="/studio" className="hover:text-foreground">Studio</Link>
      </div>
    </footer>
  )
}
