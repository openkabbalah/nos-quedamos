import { afterEach, expect, test, vi } from "vitest"
import { redactar, seguro } from "../supabase/functions/whatsapp-bot/redactar"
import type { Job } from "../supabase/functions/whatsapp-bot/flow"

afterEach(() => vi.unstubAllGlobals())
const job = { text: "¿cuánto sale?", history: [], state: {} } as unknown as Job
const env = (k: string) => (k === "ANTHROPIC_API_KEY" ? "x" : "")
const responder = (text: string) =>
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        Response.json({ content: [{ type: "thinking" }, { type: "text", text }] }),
      ),
  )

test("usa la respuesta de Claude si respeta los límites", async () => {
  responder("Sale $49.000 por mes, con 30% de descuento: $34.300 🙂")
  expect(await redactar(job, "borrador", env)).toContain("$34.300")
})
test("deriva cuando Claude no puede contestar", async () => {
  responder("DERIVAR")
  expect(await redactar(job, "borrador", env)).toBeNull()
})
test("descarta precios, enlaces, teléfonos y cupos inventados", async () => {
  for (const mala of [
    "Te lo dejo en $20.000",
    "Mirá en https://otra.com",
    "Llamame al 3534 123456",
    "Quedan 3 cupos",
    "Tenés 50% de descuento",
  ]) {
    responder(mala)
    expect(await redactar(job, "borrador", env)).toBe("borrador")
  }
  expect(seguro("", "")).toBe(false)
})
test("si falla la API sale el borrador, o una persona si no hay", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("x")))
  expect(await redactar(job, "borrador", env)).toBe("borrador")
  expect(await redactar(job, "", env)).toBeNull()
})
