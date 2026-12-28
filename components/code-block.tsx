"use client"

import { useMemo, useState } from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { highlight } from "@/lib/highlight"

/** Generated code with its file name, what to install first, and one obvious action. */
export default function CodeBlock({ fileName, code, install }: { fileName: string; code: string; install?: string }) {
  // Holds the text that was copied, so changing the code clears the tick
  const [copied, setCopied] = useState<string | null>(null)
  const tokens = useMemo(() => highlight(code), [code])
  const isCopied = copied === code

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(text)
    } catch {
      toast.error("Couldn't reach the clipboard. Select the code and copy it by hand.")
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg">
      <div className="code-panel flex h-12 shrink-0 items-center justify-between border-b border-white/8 pl-4 pr-2">
        <span className="min-w-0 truncate font-mono text-xs opacity-75">{fileName}</span>
        {install && (
          <button
            type="button"
            onClick={() => void copy(install)}
            title="Copy the install command"
            className="ml-auto mr-3 hidden min-w-0 cursor-pointer items-center gap-2 truncate rounded-md px-2 py-1 font-mono text-xs opacity-75 transition-opacity hover:opacity-100 md:flex"
          >
            {copied === install ? <Check className="h-3.5 w-3.5 shrink-0" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
            {install}
          </button>
        )}
        <Button size="sm" className="mb-0.5 h-8 w-24 gap-1.5 text-xs" onClick={() => void copy(code)}>
          {isCopied ? <Check /> : <Copy />}
          {isCopied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre className="code-panel custom-scrollbar min-h-0 flex-1 select-text overflow-auto p-4 font-mono text-[12.5px] leading-relaxed" tabIndex={0} aria-label={fileName}>
        <code>{tokens}</code>
      </pre>
    </div>
  )
}
