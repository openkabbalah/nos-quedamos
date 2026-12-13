import { notFound } from "next/navigation"
import { rpc } from "@/lib/booking-server"
import type { Property } from "@/lib/booking"
import { Booking } from "@/components/booking/booking"
import "@fontsource/cormorant-garamond/latin-600.css"

export const metadata = { robots: "noindex,nofollow", referrer: "no-referrer" }
export const dynamic = "force-dynamic"
export default async function Preview({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) notFound()
  const p = await rpc<Property | null>("demo_page", { token })
  if (!p) notFound()
  return <Booking property={p} demo panel={"/vista/" + token + "/panel"} />
}
