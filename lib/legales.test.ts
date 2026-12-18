import { afterEach, it, expect, vi } from "vitest"
const db = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }))
vi.mock("@/lib/booking-server", () => ({ backend: () => db }))
vi.mock("@/lib/contacto", () => ({ contactoEmail: "soporte@example.test" }))
import { POST } from "../app/(public)/eliminar-datos/solicitar/route"
const enviar = (email: string) =>
  POST(
    new Request("https://example.test/eliminar-datos/solicitar", {
      method: "POST",
      body: new URLSearchParams({ email }),
    }),
  )
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})
it("rechaza correo inválido antes de registrar el pedido", async () => {
  expect((await enviar("sin-correo")).headers.get("location")).toBe("/eliminar-datos#error")
  expect(db.rpc).not.toHaveBeenCalled()
})
it("avisa a soporte una vez sin enviar datos del solicitante por mail", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response())
  vi.stubGlobal("fetch", fetcher)
  vi.stubEnv("RESEND_API_KEY", crypto.randomUUID())
  vi.stubEnv("RESEND_FROM", "avisos@example.test")
  db.rpc.mockResolvedValueOnce({ data: "id-solicitud" }).mockResolvedValueOnce({ data: null })
  db.from.mockReturnValue({ update: () => ({ eq: vi.fn() }) })
  for (let i = 0; i < 2; i++)
    expect((await enviar("persona@example.test")).headers.get("location")).toBe(
      "/eliminar-datos#recibida",
    )
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(fetcher.mock.calls[0][1].body).not.toContain("persona@example.test")
  expect(db.from).toHaveBeenCalledWith("solicitudes_baja")
})
