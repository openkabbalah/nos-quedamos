import { describe, expect, it } from "vitest"
import { offerTurn, wantsOffer } from "../supabase/functions/whatsapp-bot/ofertas"
import type { Job } from "../supabase/functions/whatsapp-bot/flow"

const env = (name: string) => (name === "WA_AVISOS" ? "1" : "https://x.test")
const job = (text: string, state: Job["state"] = {}) =>
  ({ id: "m1", phone: "+5493515550101", at: Date.now(), text, state }) as Job
const sent: Job["state"] = { oferta: { previous: {}, linkSent: true } }

describe("Fechas Libres por WhatsApp", () => {
  it("reconoce el pedido y no pisa los avisos comunes", () => {
    expect(wantsOffer("Quiero publicar mis fechas libres")).toBe(true)
    expect(wantsOffer("Quiero publicar mi alojamiento gratis")).toBe(false)
    expect(offerTurn(job("Hola"), env)).toBeNull()
  })
  it("explica corto y manda el enlace", () => {
    const r = offerTurn(job("Quiero publicar mis fechas libres"), env)
    if (!r || "human" in r) throw Error()
    expect(r.reply).toContain("https://x.test/ofertas/publicar")
    expect(r.reply).toContain("precio especial")
    expect(r.state).toEqual(sent)
  })
  it("a una carga que quedó a medias le manda el enlace", () => {
    const r = offerTurn(job("Hasta el 5", { oferta: { previous: {} } }), env)
    expect(r && "reply" in r && r.reply).toContain("/ofertas/publicar")
  })
  it("después del enlace agradece o pasa a una persona, sin trabarse", () => {
    expect(offerTurn(job("Ok gracias 👍", sent), env)).toHaveProperty("reply")
    expect(offerTurn(job("Del 6 en adelante a 70 mil", sent), env)).toEqual({ human: true })
    expect(offerTurn(job("cuánto sale el sistema", sent), env)).toBeNull()
  })
})
