import { afterEach, expect, it, vi } from "vitest"
import { handle } from "../../supabase/functions/payments/service"
import { importDemo } from "./demos"

const { rpc, upload } = vi.hoisted(() => ({
  rpc: vi.fn(),
  upload: vi.fn(async () => ({ error: null })),
}))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/booking-server", () => ({
  rpc,
  backend: () => ({
    storage: {
      from: (bucket: string) => ({
        upload,
        getPublicUrl: (path: string) => ({
          data: { publicUrl: "https://storage.test/" + bucket + "/" + path },
        }),
      }),
    },
  }),
}))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

it("importa una sola copia de la foto y reemplaza las tres URL", async () => {
  const url = "https://photos.test/imagen"
  vi.stubEnv("DEMO_PHOTO_HOSTS", "photos.test")
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(new Uint8Array([255, 216, 255, 217]))),
  )
  await importDemo(
    JSON.stringify({ logo_url: url, gallery: [url], types: [{ photos: [url] }] }),
  )
  expect(upload).toHaveBeenCalledTimes(1)
  const { payload } = rpc.mock.calls[0][1]
  expect(payload.logo_url).toContain(
    "https://storage.test/property-photos/" + payload.storage_id + "/",
  )
  expect(payload.gallery).toEqual([payload.logo_url])
  expect(payload.types[0].photos).toEqual(payload.gallery)
})
it("limpia Storage aunque Mercado Pago falle y deja el precio pendiente para reintentar", async () => {
  const done: string[] = []
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body))
      if (url.endsWith("/demo_jobs")) {
        if (body.done) done.push(body.done)
        return Response.json({
          photos: ["demo"],
          plans: [{ id: "org", subscription: "sub", amount: 4900000 }],
        })
      }
      if (url.endsWith("/preapproval/sub")) return new Response(null, { status: 503 })
      if (url.endsWith("/list/property-photos")) return Response.json([{ name: "foto.jpeg" }])
      if (init.method === "DELETE" && body.prefixes[0] === "demo/foto.jpeg")
        return Response.json([])
      throw Error(url)
    }),
  )
  const result = await handle(
    new Request("https://test/payments", {
      method: "POST",
      headers: { "x-internal": "test" },
      body: JSON.stringify({ action: "maintenance" }),
    }),
    (key) => (key === "SUPABASE_URL" ? "https://db.test" : "test"),
  )
  expect(result.status).toBe(503)
  expect(done).toEqual(["demo"])
})
