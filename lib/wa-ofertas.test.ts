import { afterEach, describe, expect, it, vi } from "vitest"
import { offerTurn, readPrices, wantsOffer } from "../supabase/functions/whatsapp-bot/ofertas"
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
  it("lee los precios aunque el modelo no conteste", async () => {
    vi.setSystemTime(new Date("2026-12-30T14:00:00Z"))
    model({})
    let state: Job["state"] = {
      oferta: {
        previous: {},
        fields: {
          name: "Departamento Salta",
          locality: "Salta Capital",
          dates: [{ from: "2027-01-19", to: "2027-01-27" }],
        },
      },
    }
    const say = async (text: string) => {
      const r = await offerTurn(job(text, state), env, rpc, upload)
      if (!r || "human" in r) throw Error("derivó a una persona")
      state = r.state ?? state
      return r.reply
    }
    expect(await say("$69000")).toContain("menos de $ 69.000")
    expect(await say("$59000")).toContain("foto")
    expect(await say("seguir")).toContain("ahora $ 59.000")
    vi.useRealTimers()
  })
  it("entiende precio y descuento en la misma frase", async () => {
    vi.setSystemTime(new Date("2026-12-30T14:00:00Z"))
    model({})
    const state: Job["state"] = {
      oferta: {
        previous: {},
        fields: {
          name: "A",
          locality: "B",
          dates: [{ from: "2027-01-19", to: "2027-01-27" }],
        },
      },
    }
    const r = await offerTurn(
      job("$59000 es un Dpto p/ 2 personas y 10% de desc. por 3 noches o más", state),
      env,
      rpc,
      upload,
    )
    if (!r || "human" in r) throw Error()
    expect(r.state?.oferta?.fields.dates?.[0]).toMatchObject({ normal: 59000, price: 53100 })
    vi.useRealTimers()
  })
  it("guarda las condiciones y las muestra antes de publicar", async () => {
    vi.setSystemTime(new Date("2026-12-30T14:00:00Z"))
    model({ terms: "Mínimo 2 noches" })
    const state: Job["state"] = {
      oferta: {
        previous: {},
        askedPhoto: true,
        fields: {
          name: "A",
          locality: "B",
          dates: [{ from: "2027-01-19", to: "2027-01-27", normal: 59000, price: 53100 }],
        },
      },
    }
    const r = await offerTurn(job("mínimo 2 noches", state), env, rpc, upload)
    if (!r || "human" in r) throw Error()
    expect(r.reply).toContain("Mínimo 2 noches")
    expect(r.state?.oferta?.payload).toMatchObject({ terms: "Mínimo 2 noches" })
    vi.useRealTimers()
  })
  it("reconoce las formas comunes de escribir un precio", () => {
    for (const [text, price] of [
      ["$59000", 59000],
      ["$ 59.000", 59000],
      ["59 mil", 59000],
      ["90k", 90000],
      ["son 45.000 por noche", 45000],
      ["20", 20],
    ] as const)
      expect(readPrices(text).price).toBe(price)
    expect(readPrices("19 al 27 de enero").price).toBeUndefined()
    expect(readPrices("10% de descuento").percent).toBe(10)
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
