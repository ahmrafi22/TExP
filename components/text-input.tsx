"use client"

import { Type, X } from "lucide-react"
import { usePlaygroundStore } from "@/store/use-playground-store"

export default function TextInput() {
  const text = usePlaygroundStore((s) => s.text)
  const setText = usePlaygroundStore((s) => s.setText)

  return (
    <div className="float-plane flex h-11 items-center gap-2.5 rounded-lg pl-3.5 pr-1.5 outline-2 outline-transparent transition-[outline-color] duration-150 focus-within:outline-ring">
      <Type className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      <input
        id="canvas-text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="Animation text"
        placeholder="Type something"
        className="flex-1 min-w-0 bg-transparent text-left text-sm outline-none! placeholder:text-muted-foreground/70"
      />
      {text && (
        <button
          onClick={() => setText("")}
          aria-label="Clear text"
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/8 hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
