import type { CSSProperties } from "react"
import { validColor } from "./design"

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const n = parseInt(hex.slice(i, i + 2), 16) / 255
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function guestTheme({
  color,
  background,
}: {
  color?: string | null
  background?: string | null
}) {
  const accent = color && validColor(color) ? color : "#111111"
  const bg = background && validColor(background) ? background : "#ffffff"
  const light = luminance(accent) > 0.18
  return {
    "--primary": accent,
    "--primary-foreground": light ? "#000" : "#fff",
    "--ink": luminance(accent) > 0.13 ? "#111" : accent,
    "--link": "var(--ink)",
    "--secondary-foreground": "var(--ink)",
    "--stay-bg": luminance(bg) > 0.78 ? bg : `color-mix(in srgb, ${bg} 9%, white)`,
  } as CSSProperties
}
