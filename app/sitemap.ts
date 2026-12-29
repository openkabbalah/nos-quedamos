import { publishedTowns } from "./alojamientos/listings"
import { townPath } from "@/lib/towns"
import { enabled } from "./alojamientos/server"
import { rpc } from "@/lib/booking-server"
import { rutaCasoAlmaCalma } from "@/content/casos/alma-calma"
import type { MetadataRoute } from "next"
import { recursos, site } from "@/components/landing/site"

export const dynamic = "force-dynamic"
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const slugs = await rpc<string[]>("directory_slugs", {}).catch(() => [])
  const free = enabled ? await rpc<string[]>("free_slugs", {}).catch(() => []) : []
  const localities = await publishedTowns().catch(() => [])
  const actualizado = new Date("2026-12-13")
  return [
    { url: site + "/", lastModified: actualizado, changeFrequency: "weekly", priority: 1 },
    // Cada página de contenido publicada entra sola desde la lista de recursos.
    ...recursos.map(({ href }) => ({
      url: site + href,
      lastModified:
        href === rutaCasoAlmaCalma || href === "/embajadores"
          ? undefined
          : href === "/guia"
            ? new Date("2026-12-14")
            : actualizado,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...(enabled
      ? [
          { url: site + "/alojamientos/publicar" },
          { url: site + "/ofertas" },
          { url: site + "/ofertas/publicar" },
          ...free.map((slug) => ({ url: site + "/alojamientos/aviso/" + slug })),
        ]
      : []),
    ...localities.map((town) => ({ url: site + townPath(town) })),
    ...slugs.map((slug) => ({
      url: site + "/" + slug,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    { url: site + "/privacidad", changeFrequency: "yearly", priority: 0.1 },
    { url: site + "/terminos", changeFrequency: "yearly", priority: 0.1 },
    { url: site + "/eliminar-datos", changeFrequency: "yearly", priority: 0.1 },
  ]
}
