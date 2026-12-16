import { afterEach, expect, it, vi } from "vitest"
import { handle } from "../supabase/functions/payments/service"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it.each([
  [403, "Proveedor HTTP 403 /rest/v1/mp_accounts"],
  [200, "Respuesta inválida HTTP 200 /rest/v1/mp_accounts"],
  [0, "Error de red /rest/v1/mp_accounts"],
] as const)(
  "registra la causa sin secretos y devuelve 503 vacío (estado %i)",
  async (status, reason) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ property: "query-secret" }))
    if (status) fetchMock.mockResolvedValueOnce(new Response("body-secret", { status }))
    else fetchMock.mockRejectedValueOnce(new Error("network-secret"))
    vi.stubGlobal("fetch", fetchMock)
    const response = await handle(
      new Request("https://example.test/payments", {
        method: "POST",
        headers: { "x-internal": "header-secret" },
        body: JSON.stringify({ action: "preference", token: "token-secret" }),
      }),
      (key) => (key === "SUPABASE_URL" ? "https://db.test" : "header-secret"),
    )
    expect(fetchMock.mock.calls[1][0]).toContain("?property_id=eq.query-secret")
    expect(log.mock.calls).toEqual([["payments", "preference", reason]])
    expect(response.status).toBe(503)
    expect(await response.text()).toBe("")
  },
)

it("omite el contenido del JSON inválido antes de conocer la acción", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const response = await handle(
    new Request("https://example.test/payments", {
      method: "POST",
      headers: { "x-internal": "secret" },
      body: "token-secret",
    }),
    () => "secret",
  )
  expect(log.mock.calls).toEqual([["payments", undefined, "JSON inválido"]])
  expect(response.status).toBe(503)
  expect(await response.text()).toBe("")
})

it("registra el diagnóstico OAuth sin credenciales, incluso en cause", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const env: Record<string, string> = { MP_MODE: "sandbox", MP_CLIENT_SECRET: "secret-client" }
  const error = {
    error: "invalid_grant",
    message: "Falló secret-code con secret-client",
    status: 400,
    cause: [
      {
        description: "PKCE secret-verifier",
        code: "secret-nested",
        message: "secret-access Bearer secret-bearer",
        refresh_token: "secret-refresh",
      },
    ],
    access_token: "secret-access",
    extra: "secret-extra",
  }
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(Response.json(error, { status: 400 }))
      .mockResolvedValueOnce(new Response("secret-html", { status: 502 })),
  )
  const connect = () =>
    handle(
      new Request("https://example.test/payments", {
        method: "POST",
        headers: { "x-internal": "internal" },
        body: JSON.stringify({
          action: "connect",
          code: "secret-code",
          verifier: "secret-verifier",
        }),
      }),
      (key) => env[key] ?? "internal",
    )
  const response = await connect()
  expect(log.mock.calls).toEqual([
    ["payments", "connect", expect.stringContaining("Proveedor HTTP 400 /oauth/token")],
  ])
  const message = log.mock.calls[0][2]
  expect(message).not.toContain("secret-")
  expect(JSON.parse(message.slice(message.indexOf("{")))).toEqual({
    error: "invalid_grant",
    message: "Falló [oculto] con [oculto]",
    status: 400,
    cause: [{ description: "PKCE [oculto]", message: "[oculto] [oculto]" }],
  })
  expect(response.status).toBe(503)
  expect(await response.text()).toBe("")
  await connect()
  expect(log.mock.calls[1]).toEqual(["payments", "connect", "Proveedor HTTP 502 /oauth/token"])
})
