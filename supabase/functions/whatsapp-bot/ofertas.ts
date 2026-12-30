// Fechas Libres por WhatsApp: explicación corta y enlace para cargarlas en la web.
import { opcional } from "./fer.ts"
import { baja, derivar, type Env, type Estado, type Job } from "./flow.ts"

export type OfferDraft = { previous: Estado; linkSent?: boolean }

const clean = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim()
export const wantsOffer = (text: string) =>
  /\bfechas? libres?\b|\bpublicar (?:una |mi |mis |un )?(?:ofertas?|descuentos?|promo(?:cion)?(?:es)?)\b/.test(
    clean(text),
  )
const thanks =
  /^(?:(?:ok|oka|okey|dale|listo|genial|perfecto|buenisimo|excelente|gracias|muchas gracias|joya|de una|ahi (?:lo )?(?:cargo|veo|miro))[\s,.!]*)*[^\p{L}\p{N}]*$/u

export const explanation = (url: string) =>
  `¡Hola! 🏡 *Fechas Libres* es para llenar los días que te quedan sin reserva: los publicás con un precio especial y el viajero te escribe directo a tu WhatsApp. Gratis y sin comisión.

👉 Cargalas acá:
${url.replace(/\/$/, "")}/ofertas/publicar

Vas a necesitar:
📅 Las fechas que tenés libres
💲 El precio normal y el precio especial
📸 Una foto (opcional)

La revisamos y se publica en el día. Si se te complica, avisame y te ayudamos.`

type Answer = { reply: string; state?: Estado; log?: string } | { human: true }
export function offerTurn(j: Job, env: Env): Answer | null {
  if (opcional(env, "WA_AVISOS") !== "1") return null
  const current = j.state.oferta
  const text = clean(j.text)
  const asks = wantsOffer(text)
  if (!current && !asks) return null
  if (derivar(text) || text.split("\n").some(baja)) return null
  const previous = current ? current.previous : j.state
  // Los pedidos nuevos y las cargas que habían quedado a medias reciben el enlace.
  if (asks || !current?.linkSent)
    return {
      reply: explanation(env("APP_URL")),
      state: { oferta: { previous, linkSent: true } },
    }
  // Las preguntas por el sistema de reservas las contesta el bot general.
  if (/\bsistema\b/.test(text)) return null
  if (!j.media && !j.medias?.length && thanks.test(text))
    return { reply: "¡Genial! Cualquier duda, escribime." }
  // Si manda datos, fotos o dudas, lo ayuda una persona.
  return { human: true }
}
