import { afterEach, it, expect, vi } from "vitest"
import { listingTurn, wantsListing } from "../supabase/functions/whatsapp-bot/avisos"
import type { Job } from "../supabase/functions/whatsapp-bot/flow"
import { procesar } from "../supabase/functions/whatsapp-bot/service"
import { eventos } from "../supabase/functions/whatsapp-bot/webhook"
import { reviewMail } from "../supabase/functions/_shared/review-mail"
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
const job: Job = {
  id: "mid",
  phone: "+5493510000000",
  attempt: 1,
  enabled: true,
  limited: false,
  text: "Quiero publicar",
  state: {},
  at: Date.now(),
}
const env = (k: string) =>
  (
    ({
      WA_AVISOS: "1",
      APP_URL: "https://example.test",
      FER_EMAIL: "fer@example.test",
      BREVO_FROM: "bot@example.test",
      EMAIL_PROVIDER: "brevo",
    }) as Record<string, string>
  )[k] ?? crypto.randomUUID()
it("apagado conserva la clasificación y respuesta comercial aun si pide publicar", async () => {
  const run = async (flag?: string) => {
    const rpc = vi.fn().mockResolvedValue(true)
    const mock = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          content: [
            {
              type: "tool_use",
              name: "clasificar",
              input: {
                acepta: false,
                datos_extraidos: {},
                respuesta: "",
                intencion: "datos",
                escalar_a_humano: false,
              },
            },
          ],
        }),
      )
      .mockResolvedValueOnce(Response.json({ messages: [{ id: "salida" }] }))
    vi.stubGlobal("fetch", mock)
    await procesar(
      job,
      (k) => {
        if (k !== "WA_AVISOS") return env(k)
        if (flag === undefined) throw Error()
        return flag
      },
      rpc,
    )
    expect(JSON.parse(mock.mock.calls[0][1].body).tools[0].name).toBe("clasificar")
    expect(rpc.mock.calls[0][1]).toMatchObject({ op: "estado", data: { paso: "nombre" } })
    return rpc.mock.calls
  }
  expect(await run("0")).toEqual(await run())
})
it("no intercepta ventas, bajas ni la derivación a Fer", async () => {
  for (const text of [
    "Quiero probar Nos Quedamos 15 días gratis",
    "quiero publicar mi motor de reservas",
    "quiero publicar y hablar con Fer",
    "no quiero publicar",
    "quiero publicar en mi panel",
  ]) {
    expect(await listingTurn({ ...job, text }, env, vi.fn(), vi.fn())).toBeNull()
  }
  expect(wantsListing("Hola! Quiero publicar gratis")).toBe(true)
})
it("solo convierte el pin cuando está habilitado", () => {
  const input = {
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "1" },
              messages: [
                {
                  id: "in",
                  from: job.phone.slice(1),
                  timestamp: 123,
                  location: { latitude: -31, longitude: -64 },
                },
              ],
            },
          },
        ],
      },
    ],
  }
  expect(eventos(input, "1")[0].text).toBe("[sin texto]")
  expect(eventos(input, "1", true)[0].text).toBe("[pin -31.000000,-64.000000]")
})
it("agrupa datos y fotos, consulta novedades aparte, guarda solo hash y avisa al confirmar", async () => {
  const rpc = vi.fn().mockResolvedValue(true),
    upload = vi.fn().mockResolvedValue("https://example.test/photo")
  const input = {
    name: "Casa",
    locality: "Merlo",
    province: "San Luis",
    capacity: 4,
    price: "35000",
    arrival: "15:00",
    departure: "10:00",
    description: "Casa con jardín",
    email: "mail@example.test",
    amenities: ["pileta"],
    news: true,
  }
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ content: [{ type: "tool_use", name: "aviso", input }] }),
    )
    .mockResolvedValueOnce(Response.json({}))
  vi.stubGlobal("fetch", fetcher)
  let state: Job["state"] = {}
  async function turn(text: string, medias: string[] = []) {
    const a = await listingTurn({ ...job, state, text, medias }, env, rpc, upload)
    if (!a || "human" in a) throw Error()
    if (a.state) state = a.state
    return a
  }
  expect((await turn(job.text)).reply).toContain("llama")
  await turn("[pin -31.000000,-64.000000]")
  expect(
    (
      await turn(
        "Merlo, San Luis. Casa para cuatro, 35 mil, 15 a 10, jardín. mail@example.test",
      )
    ).reply,
  ).toContain("fotos")
  expect((await turn("[foto]\nLISTO", ["123"])).reply).toContain("novedades")
  const preview = await turn("no")
  expect(state.gratuito?.payload).toMatchObject({
    news: false,
    profile: { price: "3500000", lat: "-31.000000", photos: ["https://example.test/photo"] },
  })
  const key = preview.reply.split("#")[1].slice(0, 64)
  expect(key).toMatch(/^[a-f0-9]{64}$/)
  expect(JSON.stringify([state, preview.log])).not.toContain(key)
  expect(rpc).not.toHaveBeenCalled()
  await turn("PUBLICAR")
  expect(rpc).toHaveBeenCalledWith("wa_publicar_aviso", { mid: job.id })
  expect(JSON.parse(fetcher.mock.calls[1][1].body).to).toEqual([{ email: "fer@example.test" }])
})
it("una falla de correo no rompe el envío del aviso ni registra el destinatario", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {})
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Error("fer@example.test")))
  await reviewMail(env)
  expect(warn).toHaveBeenCalledOnce()
  expect(JSON.stringify(warn.mock.calls)).not.toContain("fer@example.test")
})

it.each([
  { enabled: false },
  { at: Date.now() - 86400001 },
  { limited: true },
  { text: "BAJA" },
])("no inicia avisos con restricciones %o", async (condition) => {
  const rpc = vi.fn().mockResolvedValue(false)
  const send = vi.fn()
  vi.stubGlobal("fetch", send)
  await procesar({ ...job, ...condition }, env, rpc)
  expect(send).not.toHaveBeenCalled()
  expect(
    rpc.mock.calls.some(
      ([name, args]) => name === "wa_publicar_aviso" || args.op === "estado",
    ),
  ).toBe(false)
})

it("acepta listo y publicar escritos de otra forma, sin confundir negaciones", async () => {
  const { esListo } = await import("../supabase/functions/whatsapp-bot/flow")
  const { esPublicar } = await import("../supabase/functions/whatsapp-bot/avisos")
  for (const t of ["listo", "listooo", "listo!!", "ya esta", "dale listo 👍"])
    expect(esListo(t), t).toBe(true)
  for (const t of ["no esta listo", "listo para que?"]) expect(esListo(t), t).toBe(false)
  for (const t of ["publicar", "publicalo", "si, publicar", "publicar!! 👍"])
    expect(esPublicar(t), t).toBe(true)
  for (const t of ["no publicar", "publicar no", "como publicar"])
    expect(esPublicar(t), t).toBe(false)
})

it("responde las opciones del saludo del anuncio y queda listo para cargar", async () => {
  const rpc = vi.fn()
  for (const [text, parte] of [
    ["¿Por qué es gratis publicar?", "pago y opcional"],
    ["¿Cómo funciona el aviso gratis?", "Arreglan entre ustedes"],
  ]) {
    const a = await listingTurn({ ...job, text }, env, rpc, vi.fn())
    if (!a || "human" in a) throw Error()
    expect(a.reply).toContain(parte)
    const b = await listingTurn(
      { ...job, state: a.state!, text: "Quiero publicar mi aviso gratis" },
      env,
      rpc,
      vi.fn(),
    )
    if (!b || "human" in b) throw Error()
    expect(b.reply).toContain("¿Cómo se llama")
  }
  expect(await listingTurn({ ...job, text: "¿Cómo funciona?" }, env, rpc, vi.fn())).toBeNull()
  expect(wantsListing("Quiero publicar mi aviso gratis")).toBe(true)
})

it("en medio de la carga contesta el precio y retoma la pregunta", async () => {
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  const gratuito = { previous: {}, fields: {}, photos: [], media: [] }
  const r = await listingTurn(
    { ...job, text: "Y cuánto valen tus servicios?", state: { gratuito } },
    env,
    vi.fn(),
    vi.fn(),
  )
  expect(r && "reply" in r && r.reply).toMatch(/aviso es gratis[\s\S]*¿Cómo se llama/)
  expect(fetch).not.toHaveBeenCalled()
})

it("el link de un embajador arranca la carga igual, con su código en el mensaje", async () => {
  const r = await listingTurn(
    { ...job, text: "Quiero publicar mi alojamiento gratis. Código de recomendación: ELI" },
    env,
    vi.fn(),
    vi.fn(),
  )
  expect(r && "reply" in r ? r.reply : "").toContain("¡Armemos tu aviso gratis!")
})
