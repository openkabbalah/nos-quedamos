import "server-only"
import { z } from "zod"
import { scheduleMetaEvent } from "./meta-capi"
import { marketingPaths } from "./meta-marketing"

export function metaRoute(name: "Lead" | "PageView") {
  const schema = z
    .object({
      eventName: z.literal(name),
      eventId: z.string().uuid(),
      url: z.string().max(512).url(),
    })
    .strict()
  // Límite local por instancia del Worker y por tipo de evento.
  const counts = new Map<string, number>()
  let minute = 0
  return async function POST(request: Request) {
    const origin = new URL(request.url).origin
    if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 })
    const now = Math.floor(Date.now() / 60000)
    if (now !== minute) {
      counts.clear()
      minute = now
    }
    const ip = request.headers.get("cf-connecting-ip") ?? "local"
    const count = counts.get(ip) ?? 0
    if (count >= 60 || (!count && counts.size >= 10000))
      return new Response(null, { status: 429 })
    counts.set(ip, count + 1)
    const data = schema.safeParse(await request.json().catch(() => null))
    if (!data.success) return new Response(null, { status: 400 })
    const source = new URL(data.data.url)
    if (source.origin !== origin || !marketingPaths.has(source.pathname))
      return new Response(null, { status: 400 })
    scheduleMetaEvent({
      eventName: name,
      eventId: data.data.eventId,
      eventSourceUrl: origin + source.pathname,
      request,
    })
    return new Response(null, { status: 204 })
  }
}
