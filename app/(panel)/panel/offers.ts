"use server"
import { serverClient } from "@/lib/supabase/server"
import { whatsappNumber } from "@/lib/phone"
import { dateError } from "@/supabase/functions/_shared/offer"

export type PanelOffers = {
  whatsapp: string | null
  today: string
  types: { id: string; name: string; price: number | null; busy: string[] }[]
  offers: {
    id: string
    offer: string
    unit: string
    from: string
    to: string
    normal: number
    price: number
    booked: boolean
  }[]
}

async function client() {
  const c = await serverClient()
  if (!c) throw Error("Falta la sesión")
  return c
}

export async function loadOffers(p: string) {
  const { data, error } = await (await client()).rpc("panel_offers", { p })
  if (error) throw Error("No se pudieron leer las ofertas")
  return data as PanelOffers
}

export async function publishOffer(
  p: string,
  unit: string,
  date: { from: string; to: string; normal: number; price: number },
) {
  const invalid = dateError(date)
  if (invalid) return invalid
  const current = await loadOffers(p)
  const phone = whatsappNumber("+54", current.whatsapp ?? "")
  if (!phone) return "Cargá el WhatsApp del alojamiento en Ajustes."
  const { error } = await (
    await client()
  ).rpc("panel_offer_publish", {
    p,
    unit_type: unit,
    starts: date.from,
    ends: date.to,
    normal: date.normal,
    price: date.price,
    phone,
  })
  if (!error) return null
  if (error.code === "23P01") return "Esas fechas ya están reservadas."
  if (error.code === "42501") return "Tu cuenta no puede publicar ofertas en este momento."
  return "No se pudo publicar. Volvé a intentar."
}

export async function removeOffer(p: string, id: string) {
  const { error } = await (await client()).rpc("panel_offer_remove", { p, target: id })
  if (error) throw Error("No se pudo bajar la oferta")
}
