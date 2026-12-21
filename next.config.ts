import type { NextConfig } from "next"
const config: NextConfig = {
  // Solo hosts verificados en Cloudflare. No hay regla genérica para el dominio de la plataforma.
  async rewrites() {
    const bindings = (process.env.BOOKING_DOMAINS || "").split(",").filter(Boolean)
    return {
      beforeFiles: bindings.map((pair) => {
        const [domain, slug] = pair.trim().split("=")
        if (
          !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) ||
          !slug ||
          !/^[a-z0-9-]+$/.test(slug) ||
          ["admin", "panel", "auth"].includes(slug)
        )
          throw Error("Dominio o alojamiento inválido")
        return {
          source: "/",
          has: [{ type: "host" as const, value: domain.replaceAll(".", "\\.") }],
          destination: "/" + slug,
        }
      }),
      afterFiles: [],
      fallback: [],
    }
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/property-photos/**",
      },
    ],
  },
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
}
export default config
