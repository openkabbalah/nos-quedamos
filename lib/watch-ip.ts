import { createHmac } from "node:crypto"

export function watchIpHash(headers: Pick<Headers, "get">) {
  const key = process.env.SUPABASE_SECRET_KEY
  if (!key) throw new Error("Falta configurar el servidor de reservas")
  // Sin Cloudflare, el entorno local comparte un único cupo conservador.
  const ip = headers.get("cf-connecting-ip")?.trim().toLowerCase() || "local"
  return createHmac("sha256", key)
    .update("availability-watch:" + ip)
    .digest("hex")
}
