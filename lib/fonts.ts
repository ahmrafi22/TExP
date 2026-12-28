// Centralized font configuration for the app
// Each entry maps a key used in config to its Google Fonts name and the weights
// that family really has (asking Google for one it lacks fails the whole request)

export const googleFonts = [
  // Sans-serif
  { key: "inter", name: "Inter", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "roboto", name: "Roboto", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "openSans", name: "Open Sans", category: "Sans-serif", weights: [300, 400, 500, 600, 700, 800] },
  { key: "lato", name: "Lato", category: "Sans-serif", weights: [100, 300, 400, 700, 900] },
  { key: "montserrat", name: "Montserrat", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "poppins", name: "Poppins", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "nunito", name: "Nunito", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { key: "raleway", name: "Raleway", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "workSans", name: "Work Sans", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "dmSans", name: "DM Sans", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { key: "outfit", name: "Outfit", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "plusJakartaSans", name: "Plus Jakarta Sans", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800] },
  { key: "spaceGrotesk", name: "Space Grotesk", category: "Sans-serif", weights: [300, 400, 500, 600, 700] },
  { key: "urbanist", name: "Urbanist", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "quicksand", name: "Quicksand", category: "Sans-serif", weights: [300, 400, 500, 600, 700] },
  { key: "rubik", name: "Rubik", category: "Sans-serif", weights: [300, 400, 500, 600, 700, 800, 900] },
  { key: "karla", name: "Karla", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800] },
  { key: "manrope", name: "Manrope", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800] },
  { key: "lexend", name: "Lexend", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "cabin", name: "Cabin", category: "Sans-serif", weights: [400, 500, 600, 700] },
  { key: "mulish", name: "Mulish", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { key: "nunitoSans", name: "Nunito Sans", category: "Sans-serif", weights: [200, 300, 400, 500, 600, 700, 800, 900, 1000] },
  { key: "josefinSans", name: "Josefin Sans", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700] },
  { key: "titilliumWeb", name: "Titillium Web", category: "Sans-serif", weights: [200, 300, 400, 600, 700, 900] },
  { key: "exo2", name: "Exo 2", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "figtree", name: "Figtree", category: "Sans-serif", weights: [300, 400, 500, 600, 700, 800, 900] },
  { key: "sora", name: "Sora", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { key: "archivo", name: "Archivo", category: "Sans-serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },

  // Serif
  { key: "playfairDisplay", name: "Playfair Display", category: "Serif", weights: [400, 500, 600, 700, 800, 900] },
  { key: "merriweather", name: "Merriweather", category: "Serif", weights: [300, 400, 500, 600, 700, 800, 900] },
  { key: "lora", name: "Lora", category: "Serif", weights: [400, 500, 600, 700] },
  { key: "crimsonText", name: "Crimson Text", category: "Serif", weights: [400, 600, 700] },
  { key: "ebGaramond", name: "EB Garamond", category: "Serif", weights: [400, 500, 600, 700, 800] },
  { key: "libreBaskerville", name: "Libre Baskerville", category: "Serif", weights: [400, 500, 600, 700] },
  { key: "cormorantGaramond", name: "Cormorant Garamond", category: "Serif", weights: [300, 400, 500, 600, 700] },
  { key: "bitter", name: "Bitter", category: "Serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "sourceSerif4", name: "Source Serif 4", category: "Serif", weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "dmSerif", name: "DM Serif Display", category: "Serif", weights: [400] },
  { key: "notoSerif", name: "Noto Serif", category: "Serif", weights: [100, 200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "vollkorn", name: "Vollkorn", category: "Serif", weights: [400, 500, 600, 700, 800, 900] },
  { key: "spectral", name: "Spectral", category: "Serif", weights: [200, 300, 400, 500, 600, 700, 800] },

  // Monospace
  { key: "jetbrainsMono", name: "JetBrains Mono", category: "Monospace", weights: [100, 200, 300, 400, 500, 600, 700, 800] },
  { key: "firaCode", name: "Fira Code", category: "Monospace", weights: [300, 400, 500, 600, 700] },
  { key: "sourceCodePro", name: "Source Code Pro", category: "Monospace", weights: [200, 300, 400, 500, 600, 700, 800, 900] },
  { key: "spaceMono", name: "Space Mono", category: "Monospace", weights: [400, 700] },
  { key: "ibmPlexMono", name: "IBM Plex Mono", category: "Monospace", weights: [100, 200, 300, 400, 500, 600, 700] },
  { key: "robotoMono", name: "Roboto Mono", category: "Monospace", weights: [100, 200, 300, 400, 500, 600, 700] },
  { key: "inconsolata", name: "Inconsolata", category: "Monospace", weights: [200, 300, 400, 500, 600, 700, 800, 900] },

  // Display / Decorative
  { key: "oswald", name: "Oswald", category: "Display", weights: [200, 300, 400, 500, 600, 700] },
  { key: "bebasNeue", name: "Bebas Neue", category: "Display", weights: [400] },
  { key: "anton", name: "Anton", category: "Display", weights: [400] },
  { key: "righteous", name: "Righteous", category: "Display", weights: [400] },
  { key: "comfortaa", name: "Comfortaa", category: "Display", weights: [300, 400, 500, 600, 700] },
  { key: "fredoka", name: "Fredoka", category: "Display", weights: [300, 400, 500, 600, 700] },
  { key: "abrilFatface", name: "Abril Fatface", category: "Display", weights: [400] },
  { key: "alfaSlabOne", name: "Alfa Slab One", category: "Display", weights: [400] },
  { key: "permanentMarker", name: "Permanent Marker", category: "Display", weights: [400] },
  { key: "pressStart2P", name: "Press Start 2P", category: "Display", weights: [400] },
  { key: "bungee", name: "Bungee", category: "Display", weights: [400] },
  { key: "bungeeShade", name: "Bungee Shade", category: "Display", weights: [400] },
  { key: "silkscreen", name: "Silkscreen", category: "Display", weights: [400, 700] },
  { key: "blackOpsOne", name: "Black Ops One", category: "Display", weights: [400] },

  // Handwriting
  { key: "pacifico", name: "Pacifico", category: "Handwriting", weights: [400] },
  { key: "dancingScript", name: "Dancing Script", category: "Handwriting", weights: [400, 500, 600, 700] },
  { key: "caveat", name: "Caveat", category: "Handwriting", weights: [400, 500, 600, 700] },
  { key: "satisfy", name: "Satisfy", category: "Handwriting", weights: [400] },
  { key: "greatVibes", name: "Great Vibes", category: "Handwriting", weights: [400] },
  { key: "lobster", name: "Lobster", category: "Handwriting", weights: [400] },
  { key: "sacramento", name: "Sacramento", category: "Handwriting", weights: [400] },
  { key: "indieFlower", name: "Indie Flower", category: "Handwriting", weights: [400] },
  { key: "kalam", name: "Kalam", category: "Handwriting", weights: [300, 400, 700] },
] as const;

/** The stylesheet that loads these fonts from Google, or null when none are used. */
export function googleFontsUrl(used: { key: string; weight: string }[]): string | null {
  const families = new Map<string, Set<number>>()
  for (const { key, weight } of used) {
    const font = googleFonts.find((f) => f.key === key)
    if (!font) continue
    const nearest = [...font.weights].sort((a, b) => Math.abs(a - Number(weight)) - Math.abs(b - Number(weight)))[0]
    families.set(font.name, (families.get(font.name) ?? new Set()).add(nearest))
  }
  if (families.size === 0) return null
  const query = [...families].map(([name, weights]) => `family=${name.replace(/ /g, "+")}:wght@${[...weights].sort((a, b) => a - b).join(";")}`)
  return `https://fonts.googleapis.com/css2?${query.join("&")}&display=swap`
}

export type FontKey = (typeof googleFonts)[number]["key"];

// Get CSS variable reference for a font key
export function getFontVariable(key: string): string {
  return `var(--font-${key})`;
}

// Get all unique categories
export function getFontCategories(): string[] {
  return [...new Set(googleFonts.map((f) => f.category))];
}
