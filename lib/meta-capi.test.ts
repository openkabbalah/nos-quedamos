import { createHash } from "node:crypto"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { sendMetaEvent } from "./meta-capi"
import { POST } from "../app/api/meta/event/route"
vi.mock("server-only", () => ({}))
const origin = "https://nosquedamos.com.ar"
const event = {
  eventName: "CompleteRegistration" as const,
  eventId: crypto.randomUUID(),
  eventSourceUrl: origin + "/registro?ref=abc",
}
const post = vi.fn<typeof fetch>()
beforeEach(() => {
  vi.stubGlobal("fetch", post)
  vi.stubEnv("META_CAPI_TOKEN", crypto.randomUUID())
})
afterEach(() => {
  post.mockReset()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

it("normaliza y aplica SHA-256 antes de enviar el evento", async () => {
  vi.stubEnv("META_CAPI_TEST_CODE", "prueba")
  post.mockResolvedValue(new Response())
  const headers = new Headers({
    "cf-connecting-ip": "192.0.2.1",
    "user-agent": "browser",
    cookie: "_fbp=uno; _fbc=dos; otra=tres",
  })
  await sendMetaEvent({
    ...event,
    request: { headers },
    email: " TEST @Example.Test ",
    phone: "+54 (9) 123-456",
  })
  const hash = (s: string) => createHash("sha256").update(s).digest("hex")
  const body = JSON.parse(String(post.mock.calls[0]?.[1]?.body))
  expect(body).toEqual({
    test_event_code: "prueba",
    data: [
      {
        event_name: event.eventName,
        event_id: event.eventId,
        event_time: expect.any(Number),
        event_source_url: origin + "/registro",
        action_source: "website",
        user_data: {
          client_ip_address: "192.0.2.1",
          client_user_agent: "browser",
          fbp: "uno",
          fbc: "dos",
          em: [hash("test@example.test")],
          ph: [hash("549123456")],
        },
      },
    ],
  })
})
it("omite envíos sin configurar", async () => {
  vi.stubEnv("META_CAPI_TOKEN", undefined)
  await sendMetaEvent(event)
  expect(post.mock.calls.length).toBe(0)
})
it("usa Bearer sin token en la URL ni opciones incompatibles con Workers", async () => {
  post.mockResolvedValue(new Response())
  await sendMetaEvent(event)
  const [url, init] = post.mock.calls[0]
  expect(new URL(String(url)).search).toBe("")
  expect(
    new Headers(init?.headers).get("authorization") ===
      "Bearer " + process.env.META_CAPI_TOKEN,
  ).toBe(true)
  expect(init?.cache).toBeUndefined()
  expect(init?.redirect).toBe("manual")
  expect(init?.signal).toBeInstanceOf(AbortSignal)
})

it("diagnostica excepciones sin exponer la URL, credenciales ni contacto", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {})
  const token = process.env.META_CAPI_TOKEN
  post.mockRejectedValue(
    new TypeError(
      `Invalid redirect https://graph.facebook.com/events?access_token=${token} ${token} test@example.test`,
    ),
  )
  await expect(sendMetaEvent(event)).resolves.toBeUndefined()
  expect(log.mock.calls).toEqual([
    ["Meta CAPI sin envío", "TypeError: Invalid redirect [URL] [token] [dato]"],
  ])
})

it("registra el estado y el error de Meta sin valores privados", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {})
  const headers = new Headers({ "cf-connecting-ip": "2001:db8::1", cookie: "_fbp=privado" })
  post.mockResolvedValue(
    Response.json(
      {
        error: {
          code: 190,
          message: `Invalid token ${process.env.META_CAPI_TOKEN} 2001:db8::1 privado`,
        },
      },
      { status: 401 },
    ),
  )
  await expect(sendMetaEvent({ ...event, request: { headers } })).resolves.toBeUndefined()
  expect(log.mock.calls).toEqual([
    ["Meta CAPI", 401, 190, "Invalid token [token] [dato] [dato]"],
  ])
})

it("conserva el estado HTTP si la respuesta no es JSON", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {})
  post.mockResolvedValue(new Response("texto privado", { status: 502 }))
  await expect(sendMetaEvent(event)).resolves.toBeUndefined()
  expect(log.mock.calls).toEqual([["Meta CAPI", 502, "sin código", "sin mensaje"]])
})
function request(eventName: string, path = "/") {
  return new Request(origin + "/api/meta/event", {
    method: "POST",
    headers: { origin },
    body: JSON.stringify({ eventName, eventId: event.eventId, url: origin + path }),
  })
}
it("restringe la ruta a Lead y a páginas de marketing", async () => {
  vi.stubEnv("META_CAPI_TOKEN", undefined)
  for (const name of ["PageView", "CompleteRegistration"])
    expect((await POST(request(name))).status).toBe(400)
  for (const path of [
    "/panel",
    "/admin",
    "/auth",
    "/visita/x",
    "/alma-calma",
    "/motor-de-reservas-falso",
  ])
    expect((await POST(request("Lead", path))).status).toBe(400)
  expect((await POST(request("Lead", "/guia"))).status).toBe(204)
})
