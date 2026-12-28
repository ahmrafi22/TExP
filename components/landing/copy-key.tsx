"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

/** Copies some text and says so on the key itself. */
export default function CopyKey({ text, label, className }: { text: string | (() => Promise<string>); label: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === "string" ? text : await text())
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      toast.error("Couldn't reach the clipboard.")
    }
  }
  return (
    <button type="button" onClick={copy} className={cn("flex h-8 cursor-pointer items-center gap-1.5 rounded-md px-2.5 text-xs font-medium hover:bg-current/10", className)}>
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  )
}
