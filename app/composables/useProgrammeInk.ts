const WHITE = '#ffffff'
const INK = '#101110'

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = Number.parseInt(m[1]!, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** WCAG relative luminance (0 = black, 1 = white). */
function relativeLuminance([r, g, b]: [number, number, number]): number {
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

/** Minimum WCAG contrast (3:1, large-text level) before we fall back to dark ink. */
const MIN_WHITE_CONTRAST = 3

/**
 * Text colour that reads on a full programme-colour background.
 * Prefers white; only switches to near-black when white would be too faint.
 */
export function inkForColor(color?: string): string {
  const rgb = color ? hexToRgb(color) : null
  if (!rgb) return WHITE
  const L = relativeLuminance(rgb)
  const contrastWhite = 1.05 / (L + 0.05)
  return contrastWhite >= MIN_WHITE_CONTRAST ? WHITE : INK
}

export function useProgrammeInk() {
  return (color?: string) => inkForColor(color)
}
