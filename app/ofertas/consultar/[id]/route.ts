import { NextRequest, NextResponse } from "next/server"
import { rpc } from "@/lib/booking-server"
import { shortDate } from "../../../../supabase/functions/_shared/offer"

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (req.headers.get("sec-fetch-site") === "cross-site")
    return new Response(null, { status: 403 })
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response(null, { status: 404 })
  const offer = await rpc<{ whatsapp: string; from: string; to: string } | null>(
    "offer_contact",
    { target: id },
  )
  if (!offer) return new Response(null, { status: 404 })
  const text = `¡Hola! Vi en Fechas Libres tu oferta del ${shortDate(offer.from)} al ${shortDate(offer.to)}. ¿Sigue disponible?`
  return NextResponse.redirect(
    "https://wa.me/" + offer.whatsapp.slice(1) + "?text=" + encodeURIComponent(text),
    303,
  )
}
