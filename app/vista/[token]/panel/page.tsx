import { notFound } from "next/navigation"
import { backend, rpc } from "@/lib/booking-server"
import type { Property } from "@/lib/booking"
import { localDate } from "@/lib/dates"
import { demoData } from "@/lib/demo-panel"
import { DemoPanel } from "@/components/panel/demo-panel"

export const metadata = { robots: "noindex,nofollow", referrer: "no-referrer" }
export const dynamic = "force-dynamic"

// Panel de muestra: solo lectura, sin sesión y con datos de ejemplo en memoria.
export default async function SamplePanel({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(token)) notFound()
  const page = await rpc<Property | null>("demo_page", { token })
  if (!page) notFound()
  const db = backend()
  const [property, types, units, templates, holidays] = await Promise.all([
    db.from("properties").select("*").eq("id", page.id).eq("status", "demo").single(),
    db.from("unit_types").select("*").eq("property_id", page.id).order("name"),
    db
      .from("units")
      .select("id,name,unit_type_id,sort_order")
      .eq("property_id", page.id)
      .order("sort_order"),
    db.from("message_templates").select("*").eq("property_id", page.id).order("event"),
    db
      .from("holidays")
      .select("day,name,long_weekend")
      .eq("property_id", page.id)
      .order("day"),
  ])
  if (property.error || !property.data) notFound()
  // El token y los datos bancarios no viajan al navegador.
  const { demo_token: _token, bank_details: _bank, ...safe } = property.data
  void _token
  void _bank
  const today = localDate(new Date())
  const data = demoData({
    token,
    today,
    property: safe,
    types: types.data ?? [],
    units: units.data ?? [],
    templates: templates.data ?? [],
    holidays: holidays.data ?? [],
  })
  return <DemoPanel token={token} name={page.name} today={today} data={data} />
}
