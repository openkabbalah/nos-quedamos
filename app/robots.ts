import type { MetadataRoute } from "next"
import { site } from "@/components/landing/site"

// Buscadores clásicos y de IA pueden leer las páginas públicas.
// Panel, administración, demos privadas y enlaces de huéspedes quedan afuera.
const privado = ["/panel", "/admin", "/auth", "/vista/", "/visita/", "/ical/", "/espera"]
const ia = [
  "OAI-SearchBot",
  "GPTBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "Google-Extended",
  "Applebot-Extended",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: privado },
      ...ia.map((userAgent) => ({ userAgent, allow: "/", disallow: privado })),
    ],
    sitemap: site + "/sitemap.xml",
    host: site,
  }
}
