import { afterEach, describe, expect, it, vi } from "vitest"
import { offerTurn, wantsOffer } from "../supabase/functions/whatsapp-bot/ofertas"
import type { Job } from "../supabase/functions/whatsapp-bot/flow"

const env = (name: string) =>
  name === "WA_AVISOS" ? "1" : name === "APP_URL" ? "https://x.test" : "k"
const job = (text: string, state: Job["state"] = {}, extra: Partial<Job> = {}) =>
  ({ id: "m1", phone: "+5493515550101", at: Date.now(), text, state, ...extra }) as Job
const rpc = vi.fn(async (): Promise<unknown> => true)
const upload = vi.fn(async () => "https://x.test/foto.jpg")
const year = new Date().getFullYear() + 1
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
  it("pide todo junto, después solo lo que falta, y confirma", async () => {
    const first = await offerTurn(job("Quiero publicar mis fechas libres"), env, rpc, upload)
    if (!first || "human" in first) throw Error()
    expect(first.reply).toContain("en un solo mensaje")

    model({
      name: "El Sol",
      dates: [{ from: `${year}-01-10`, to: `${year}-01-15`, price: 70000 }],
    })
    // Fechas dentro de los 12 meses.
    vi.setSystemTime(new Date(`${year - 1}-12-29T12:00:00Z`))
    const second = await offerTurn(
      job("El Sol del 10 al 15 a 70 mil", first.state),
      env,
      rpc,
      upload,
    )
    if (!second || "human" in second) throw Error()
    expect(second.reply).toBe("Me falta la localidad, el precio normal por noche.")

    model({
      locality: "Mina Clavero",
      dates: [{ from: `${year}-01-10`, to: `${year}-01-15`, normal: 90000, price: 70000 }],
    })
    const third = await offerTurn(
      job("Mina Clavero, normal 90000", second.state),
      env,
      rpc,
      upload,
    )
    if (!third || "human" in third) throw Error()
    expect(third.reply).toContain("foto")

    const preview = await offerTurn(job("seguir", third.state), env, rpc, upload)
    if (!preview || "human" in preview) throw Error()
    expect(preview.reply).toContain("22% menos")
    expect(preview.log).toBe("Vista previa de oferta")

    const done = await offerTurn(job("publicar", preview.state), env, rpc, upload)
    expect(rpc).toHaveBeenCalledWith("wa_publicar_oferta", { mid: "m1" })
    expect(done && "reply" in done && done.reply).toContain("La revisamos")
    vi.useRealTimers()
  })
  it("deja pasar otros temas al bot general", async () => {
    model({ other: true })
    const state = { oferta: { previous: {}, fields: {} } }
    expect(
      await offerTurn(job("cuanto sale el sistema 1", state), env, rpc, upload),
    ).toBeNull()
  })
})
