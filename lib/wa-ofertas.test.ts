import { afterEach, describe, expect, it, vi } from "vitest"
import { offerTurn, wantsOffer } from "../supabase/functions/whatsapp-bot/ofertas"
import type { Job } from "../supabase/functions/whatsapp-bot/flow"

const env = (name: string) =>
  name === "WA_AVISOS" ? "1" : name === "APP_URL" ? "https://x.test" : "k"
const job = (text: string, state: Job["state"] = {}, extra: Partial<Job> = {}) =>
  ({ id: "m1", phone: "+5493515550101", at: Date.now(), text, state, ...extra }) as Job
const rpc = vi.fn(async (): Promise<unknown> => true)
const upload = vi.fn(async () => "https://x.test/foto.jpg")
const model = (input: object) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      Response.json({ content: [{ type: "tool_use", name: "oferta", input }] }),
    ),
  )
afterEach(() => vi.unstubAllGlobals())

describe("Fechas Libres por WhatsApp", () => {
  it("reconoce el pedido y no pisa los avisos comunes", () => {
    expect(wantsOffer("Quiero publicar mis fechas libres")).toBe(true)
    expect(wantsOffer("Quiero publicar mi alojamiento gratis")).toBe(false)
  })
  it("pregunta de a una, entiende la charla real y confirma", async () => {
    vi.setSystemTime(new Date("2026-12-30T12:00:00Z"))
    let state: Job["state"] = {}
    const say = async (text: string, data?: object) => {
      model(data ?? {})
      const r = await offerTurn(job(text, state), env, rpc, upload)
      if (!r || "human" in r) throw Error("sin respuesta")
      state = r.state ?? state
      return r
    }
    expect((await say("Quiero publicar mis fechas libres")).reply).toContain("Cómo se llama")
    expect(
      (await say("Alojamiento en San Lorenzo", { locality: "San Lorenzo" })).reply,
    ).toContain("Cómo se llama")
    expect((await say("El Sol", { name: "El Sol" })).reply).toContain("Desde qué día")
    expect(
      (await say("Apartir del 6 de enero", { dates: [{ from: "2027-01-06" }] })).reply,
    ).toContain("Hasta qué día")
    expect((await say("no sé", { noEndDate: true })).reply).toContain("normalmente por noche")
    expect(
      (await say("20 por persona", { perPerson: true, dates: [{ normal: 20 }] })).reply,
    ).toContain("menos de $ 20.000")
    expect((await say("25", { dates: [{ price: 25 }] })).reply).toContain("menor al normal")
    expect((await say("15", { dates: [{ price: 15 }] })).reply).toContain("foto")
    const preview = await say("seguir")
    expect(preview.reply).toContain("25% menos")
    expect(preview.reply).toContain("por persona")
    expect(preview.reply).toContain("30 días")
    await say("publicar")
    expect(rpc).toHaveBeenCalledWith("wa_publicar_oferta", { mid: "m1" })
    vi.useRealTimers()
  })
  it("no repite lo mismo: a la tercera avisa a Fer", async () => {
    model({})
    const first = await offerTurn(
      job("mmm", { oferta: { previous: {}, fields: {} } }),
      env,
      rpc,
      upload,
    )
    if (!first || "human" in first) throw Error()
    expect(first.reply).toContain("no te entendí")
    expect(await offerTurn(job("eee", first.state), env, rpc, upload)).toEqual({ human: true })
  })
  it("deja pasar otros temas al bot general", async () => {
    model({ other: true })
    const state = { oferta: { previous: {}, fields: {} } }
    expect(
      await offerTurn(job("cuanto sale el sistema 1", state), env, rpc, upload),
    ).toBeNull()
  })
})
