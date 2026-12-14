import { readFileSync, statSync } from "node:fs"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it } from "vitest"
import { Logo } from "./logo"

it("incluye los archivos de marca, los favicons y los íconos del panel", () => {
  const manifest = JSON.parse(readFileSync("public/panel.webmanifest", "utf8"))
  for (const file of [
    "public/logo.svg",
    "public/logo-claro.svg",
    "app/icon.svg",
    "app/favicon.ico",
    "app/apple-icon.png",
    "public/icons/apple-touch-icon.png",
    ...manifest.icons.map(({ src }: { src: string }) => "public" + src),
  ]) {
    expect(statSync(file).size, file).toBeGreaterThan(0)
  }
})

it.each(["claro", "oscuro"] as const)(
  "renderiza el logo %s igual al SVG de marca",
  (variant) => {
    const svg = readFileSync(
      variant === "claro" ? "public/logo-claro.svg" : "public/logo.svg",
      "utf8",
    )
    const markup = renderToStaticMarkup(<Logo size={28} variant={variant} className="marca" />)
    expect(markup).toContain('width="28" height="28" class="marca"')
    expect(markup).toContain('aria-hidden="true"')
    for (const [attribute] of svg.matchAll(
      /(?:viewBox|d|stroke|stroke-width|stroke-linecap|stroke-linejoin|fill)="[^"]+"/g,
    )) {
      expect(markup).toContain(attribute)
    }
  },
)
