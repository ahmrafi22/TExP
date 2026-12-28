import type { ReactNode } from "react"

const KINDS = ["comment", "string", "keyword", "number", "call"]

// One capture group per kind, in the same order
const TOKEN = new RegExp(
  [
    /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)/,
    /("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`[^`]*`)/,
    /(?<![.\w])(import|from|export|default|const|let|function|return|if|new|as|null|true|false)\b/,
    /((?<![\w.#-])-?\d+(?:\.\d+)?\b)/,
    /([A-Za-z_$][\w$]*(?=\())/,
  ].map((r) => r.source).join("|"),
  "g",
)

/** Small, dependency-free colouring for the JS/TSX/Vue this app generates. */
export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const match of code.matchAll(TOKEN)) {
    const kind = KINDS[match.slice(1).findIndex((group) => group !== undefined)]
    if (match.index > last) out.push(code.slice(last, match.index))
    out.push(<span key={match.index} className={`tok-${kind}`}>{match[0]}</span>)
    last = match.index + match[0].length
  }
  out.push(code.slice(last))
  return out
}
