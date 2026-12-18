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
  vi.stubEnv("EMAIL_PROVIDER", "resend")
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
  expect(fetcher.mock.calls[0][0]).toBe("https://api.resend.com/emails")
  expect(fetcher.mock.calls[0][1].headers["Idempotency-Key"]).toBe("baja-id-solicitud")
  expect(db.from).toHaveBeenCalledWith("solicitudes_baja")
})

it.each([201, 503])(
  "usa Brevo sin Resend y sólo marca el aviso aceptado (%i)",
  async (status) => {
    const id = crypto.randomUUID()
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status }))
    vi.stubGlobal("fetch", fetcher)
    vi.stubEnv("EMAIL_PROVIDER", undefined)
    vi.stubEnv("RESEND_API_KEY", undefined)
    vi.stubEnv("RESEND_FROM", undefined)
    vi.stubEnv("BREVO_API_KEY", crypto.randomUUID())
    vi.stubEnv("BREVO_FROM", "avisos@example.test")
    vi.stubEnv("SUPPORT_EMAIL", "interno@example.test")
    db.rpc.mockResolvedValue({ data: id })
    const eq = vi.fn()
    const update = vi.fn(() => ({ eq }))
    db.from.mockReturnValue({ update })
    const result = await enviar("persona@example.test")
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe("https://api.brevo.com/v3/smtp/email")
    expect(JSON.parse(init.body)).toMatchObject({
      to: [{ email: "interno@example.test" }],
      headers: { idempotencyKey: id },
    })
    expect(result.headers.get("location")).toBe(
      "/eliminar-datos#" + (status === 201 ? "recibida" : "sin-aviso"),
    )
    if (status === 201) {
      expect(update).toHaveBeenCalledWith({ avisada_at: expect.any(String) })
      expect(eq).toHaveBeenCalledWith("id", id)
    } else expect(db.from).not.toHaveBeenCalled()
  },
)
