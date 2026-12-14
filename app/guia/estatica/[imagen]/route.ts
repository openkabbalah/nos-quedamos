import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { guias } from "@/content/guia.json"

// SMIL se ejecuta dentro del SVG, fuera del alcance del CSS de la página.
// Generamos solo los archivos enumerados en el contenido, durante el build.
export const dynamic = "force-static"
export const dynamicParams = false

export function generateStaticParams() {
  return guias.flatMap(({ pasos }) => pasos.map(({ imagen }) => ({ imagen })))
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ imagen: string }> },
) {
  const { imagen } = await params
  if (!guias.some((g) => g.pasos.some((p) => p.imagen === imagen)))
    return new Response(null, { status: 404 })
  const svg = await readFile(join(process.cwd(), "public", "guia", imagen), "utf8")
  return new Response(svg.replace(/<animate\b[^>]*\/>/g, ""), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  })
}
