import Link from "next/link"
import TexpLogo from "@/components/texp-logo"
import ThemeToggle from "@/components/theme-toggle"

const LINK = "rounded-md px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"

/** Header for the public pages around the studio. The page scrolls underneath it. */
export default function SiteHeader() {
  return (
    <header className="glass-bar sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:gap-6 sm:px-6">
        <Link href="/" aria-label="TExP home" className="rounded-sm">
          <TexpLogo className="h-[22px] w-auto text-foreground" />
        </Link>
        <nav aria-label="Main" className="flex items-center text-[13px]">
          <Link href="/effects" className={LINK}>Effects</Link>
          <Link href="/#inside" className={`${LINK} max-sm:hidden`}>What&apos;s inside</Link>
          <Link href="/#details" className={`${LINK} max-sm:hidden`}>Details</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/studio" className="key-ink mb-[2px] flex h-8 items-center whitespace-nowrap rounded-md px-3 text-xs font-medium">Open the studio</Link>
        </div>
      </div>
    </header>
  )
}
