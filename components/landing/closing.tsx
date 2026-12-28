"use client"

import { useState, type FormEvent } from "react"
import { documentFromPreset, encodeLink } from "@/lib/document"

/** The last thing on the page is the first thing you'd do in the studio. */
export default function Closing() {
  const [text, setText] = useState("")
  const start = async (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return window.location.assign("/studio")
    window.location.assign(`/studio${await encodeLink({ mode: "text", text: documentFromPreset("couture", text.trim())! })}`)
  }
  return (
    <section aria-labelledby="closing" className="closing relative overflow-hidden border-t border-border">
      <div aria-hidden className="closing-floor canvas-grid" />
      <form onSubmit={start} className="relative mx-auto flex max-w-6xl flex-col items-center px-4 pb-36 pt-28 text-center sm:px-6">
        <h2 id="closing" className="text-[15px] font-medium text-muted-foreground">What should move first?</h2>
        <input
          aria-labelledby="closing"
          value={text}
          maxLength={60}
          placeholder="Type your words"
          onChange={(e) => setText(e.target.value)}
          className="mt-4 w-full border-b-2 border-border bg-transparent pb-3 text-center caret-ring transition-colors focus:border-ring text-[clamp(2.4rem,8vw,6rem)] font-extrabold leading-[1.1] tracking-[-0.045em] text-foreground outline-none! placeholder:text-foreground/22"
        />
        <button type="submit" className="key-primary mt-10 flex h-12 cursor-pointer items-center rounded-md px-6 text-[15px] font-semibold">
          {text.trim() ? "Animate it in the studio" : "Open the studio"}
        </button>
      </form>
    </section>
  )
}
