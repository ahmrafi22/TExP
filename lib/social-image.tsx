import { ImageResponse } from "next/og"

export const socialImageSize = { width: 1200, height: 630 }

/** Only the glyphs needed, in the site's own typeface. Falls back to the default font offline. */
async function archivo(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Archivo:wght@800&text=${encodeURIComponent(text)}`)).text()
    const url = /src: url\((.+?)\) format\('(?:opentype|truetype)'\)/.exec(css)?.[1]
    return url ? await (await fetch(url)).arrayBuffer() : null
  } catch {
    return null
  }
}

/** Link-preview card: the name, caught mid-animation. */
export async function socialImage(title: string, subtitle: string) {
  const font = await archivo(`${title}${subtitle}TExP`)
  const letters = Array.from(title)
  const size = Math.min(150, 1500 / letters.length)
  // The dark theme's own tokens, as plain colours: this renderer has no OKLCH
  const [ground, ink, muted, lime] = ["#0b0d10", "#eef0ec", "#9a9fa8", "#b4f03f"]
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: ground, color: ink, fontFamily: "Archivo" }}>
        <div style={{ display: "flex", fontSize: 34 }}>TExP</div>
        <div style={{ display: "flex", fontSize: size }}>
          {letters.map((letter, i) => {
            // Settled on the left, still arriving on the right
            const p = Math.max(0, (i / letters.length - 0.45) / 0.55)
            return (
              <div key={i} style={{ display: "flex", whiteSpace: "pre", opacity: 1 - p * 0.75, transform: `translateY(${-p * 90}px)`, color: p > 0 ? lime : ink }}>
                {letter}
              </div>
            )
          })}
        </div>
        <div style={{ display: "flex", fontSize: 34, color: muted }}>{subtitle}</div>
      </div>
    ),
    { ...socialImageSize, ...(font ? { fonts: [{ name: "Archivo", data: font, weight: 800 as const }] } : {}) },
  )
}
