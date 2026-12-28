"use client"

import { Button } from "@/components/ui/button"

export default function StudioError({
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <h1 className="text-lg font-semibold text-foreground">This screen could not finish loading</h1>
      <Button className="rounded-md" onClick={reset}>Try again</Button>
    </div>
  )
}
