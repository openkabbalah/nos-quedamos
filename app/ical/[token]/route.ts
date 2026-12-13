import { rpc } from "@/lib/booking-server"
import { toIcs } from "@/lib/plan"

export const dynamic = "force-dynamic"
export async function GET(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const token = (await params).token.replace(/\.ics$/, "")
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token))
    return new Response("No encontrado", { status: 404 })
  const data = await rpc<{
    name: string
    events: { id: string; start: string; end: string }[]
  } | null>("ical_export", { token })
  if (!data) return new Response("No encontrado", { status: 404 })
  return new Response(toIcs(data.name, data.events), {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex",
    },
  })
}
