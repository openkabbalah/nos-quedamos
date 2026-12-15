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
