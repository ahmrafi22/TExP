"use client"

import { useState } from "react"
import CopyKey from "@/components/landing/copy-key"
import Segmented from "@/components/segmented"
import { highlight } from "@/lib/highlight"

export type CodeSamples = Record<"react" | "vue" | "vanilla", string>
const FRAMEWORKS = [
  { value: "react", label: "React" },
  { value: "vue", label: "Vue" },
  { value: "vanilla", label: "JavaScript" },
] as const

export default function CodeDemo({ samples }: { samples: CodeSamples }) {
  const [framework, setFramework] = useState<keyof CodeSamples>("react")
  return (
    <div className="absolute inset-0 flex flex-col gap-3 px-5 pt-5">
      <Segmented label="Framework" value={framework} options={FRAMEWORKS} onChange={setFramework} />
      <div className="code-panel relative min-h-0 flex-1 overflow-hidden rounded-lg">
        <pre key={framework} tabIndex={0} aria-label="Exported code" className="custom-scrollbar animate-fade-in h-full overflow-auto p-4 font-mono text-[11.5px] leading-[1.7]">{highlight(samples[framework])}</pre>
        <CopyKey text={samples[framework]} label="Copy" className="absolute right-2 top-2 bg-[oklch(0.24_0.01_260)]" />
      </div>
    </div>
  )
}
