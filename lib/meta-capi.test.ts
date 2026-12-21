import { POST as pageView } from "../app/api/meta/page-view/route"
import { track } from "./meta-pixel"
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

function sent() {
  return JSON.parse(String(post.mock.calls[0][1]?.body)).data[0]
}

it.each([
  ["_fbc=original; _fbp=browser", "client", "?fbclid=Xy", "", "original"],
  ["", "client", "?fbclid=Xy", "", "client"],
  ["", undefined, "?fbclid=Xy_9", "", "fb.1.1234567890000.Xy_9"],
  ["", undefined, "", origin + "/?fbclid=AbC", "fb.1.1234567890000.AbC"],
  ["", undefined, "", "https://example.org/?fbclid=AbC", undefined],
  ["", undefined, "", "", undefined],
] as const)(
  "prioriza cookie, cliente, URL y referer (%#)",
  async (cookie, fbc, query, referer, expected) => {
    vi.spyOn(Date, "now").mockReturnValue(1234567890000)
    post.mockResolvedValue(new Response())
    await sendMetaEvent({
      ...event,
      eventSourceUrl: origin + "/" + query,
      request: { headers: new Headers({ cookie, referer }) },
      fbc,
      fbp: "clientBrowser",
    })
    expect(sent().user_data.fbc).toBe(expected)
    expect(sent().user_data.fbp).toBe(cookie ? "browser" : "clientBrowser")
    expect(sent().event_source_url).toBe(origin + "/")
  },
)

it.each([
  ["0353 15 123 4567", "5493531234567"],
  ["00 55 51 99999-8888", "5551999998888"],
  ["123", undefined],
])("normaliza el contacto de Lead (%#)", async (phone, expected) => {
  const externalId = crypto.randomUUID()
  post.mockResolvedValue(new Response())
  const result = await POST(
    new Request(origin + "/api/meta/event", {
      method: "POST",
      headers: { origin },
      body: JSON.stringify({
        eventName: "Lead",
        eventId: event.eventId,
        url: origin + "/registro",
        externalId,
        email: " TEST@example.test ",
        phone,
        fbc: "abc",
        fbp: "def",
      }),
    }),
  )
  expect(result.status).toBe(204)
  await vi.waitFor(() => expect(post).toHaveBeenCalledOnce())
  const hash = (s: string) => createHash("sha256").update(s).digest("hex")
  expect(sent().user_data).toEqual({
    external_id: [hash(externalId)],
    em: [hash("test@example.test")],
    ...(expected ? { ph: [hash(expected)] } : {}),
    fbc: "abc",
    fbp: "def",
  })
  expect(sent().event_id).toBe(event.eventId)
})

it("persiste el primer clic y comparte IDs en ambos canales", async () => {
  const fbq = vi.fn()
  const location = new URL(origin + "/?fbclid=MiXeD")
  vi.stubGlobal("window", { fbq, location })
  vi.stubGlobal("document", { cookie: "_fbp=browser" })
  post.mockResolvedValue(new Response())
  track("PageView")
  expect(document.cookie).toMatch(
    /^_fbc=fb\.1\.\d+\.MiXeD; Path=\/; Max-Age=7776000; SameSite=Lax; Secure$/,
  )
  location.search = ""
  track("Lead")
  track("Lead")
  const bodies = post.mock.calls.map(([, init], i) => {
    const body = JSON.parse(String(init?.body))
    expect(fbq.mock.calls[i][3]).toEqual({ eventID: body.eventId })
    return body
  })
  expect(bodies[0].fbp).toBe("browser")
  expect(bodies[0].externalId).toBeUndefined()
  expect(bodies[1].fbc).toBe(bodies[0].fbc)
  expect(bodies[1].externalId).toBeTruthy()
  expect(bodies[1].externalId).toBe(bodies[2].externalId)
  expect(bodies[1].eventId).not.toBe(bodies[2].eventId)
  post.mockClear()
  expect(
    (
      await pageView(
        new Request(origin + "/api/meta/page-view", {
          method: "POST",
          headers: { origin },
          body: JSON.stringify(bodies[0]),
        }),
      )
    ).status,
  ).toBe(204)
  expect(sent().user_data).toEqual({ fbp: "browser", fbc: bodies[0].fbc })
})

it("oculta el clic y los identificadores en errores del proveedor", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {})
  post.mockRejectedValue(new Error("fb.1.1234567890000.MixClick MixClick privateBrowser"))
  await sendMetaEvent({ ...event, fbc: "fb.1.1234567890000.MixClick", fbp: "privateBrowser" })
  expect(JSON.stringify(log.mock.calls)).not.toMatch(/MixClick|privateBrowser/)
})
