import { afterEach, expect, it, vi } from "vitest"
import { eventos, handle, firmado } from "../supabase/functions/whatsapp-bot/webhook"
import {
  baja,
  decidir,
  extraido,
  interpretar,
  type Job,
} from "../supabase/functions/whatsapp-bot/flow"
import { contenido } from "../supabase/functions/whatsapp-bot/templates"
import { backend, enviar, procesar } from "../supabase/functions/whatsapp-bot/service"
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
})
const env = () => crypto.randomUUID()
const job: Job = {
  id: "m",
  at: Date.now(),
  text: "Hola",
  state: {},
  enabled: true,
  limited: false,
  attempt: 1,
  phone: "+5493510000000",
}
it("rechaza la firma incorrecta antes de acceder a la cola y verifica el cuerpo crudo", async () => {
  const secret = env(),
    bytes = new TextEncoder().encode('{"entry":[]}')
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const header =
    "sha256=" + Buffer.from(await crypto.subtle.sign("HMAC", key, bytes)).toString("hex")
  expect(await firmado(bytes.buffer, header, secret)).toBe(true)
  const rpc = vi.fn()
  const res = await handle(
    new Request("https://example.test", {
      method: "POST",
      body: "{}",
      headers: { "X-Hub-Signature-256": header },
    }),
    () => secret,
    rpc,
    vi.fn(),
  )
  expect(res.status).toBe(401)
  expect(rpc).not.toHaveBeenCalled()
})
it("no procesa ecos como consultas ni cruza números", () => {
  const m = {
    id: "e",
    timestamp: "1700000000",
    to: job.phone.slice(1),
    text: { body: "Hola" },
  }
  const metadata = { phone_number_id: "1" }
  const input = {
    entry: [
      {
        changes: [
          { field: "smb_message_echoes", value: { metadata, message_echoes: [m] } },
          {
            field: "history",
            value: { metadata, history: [{ threads: [{ messages: [m] }] }] },
          },
          {
            field: "smb_app_state_sync",
            value: { metadata, state_sync: [{ messages: [m] }] },
          },
        ],
      },
    ],
  }
  expect(eventos(input, "2")).toEqual([])
  expect(eventos(input, "1").map((x) => [x.author, x.history])).toEqual([
    ["fer", false],
    ["fer", true],
    ["fer", true],
  ])
})
it("solo habilita plantillas al cumplir 24 horas", () => {
  expect(contenido(0, 86399999, "hola")?.type).toBe("text")
  expect(contenido(0, 86400000, "hola")).toBeNull()
  expect(contenido(0, 86400000, "hola", "bienvenida")?.type).toBe("template")
})
const tool = {
  datos_extraidos: { nombre: "Sol", localidad: "Córdoba" },
  respuesta: "texto no autorizado",
  intencion: "datos",
  escalar_a_humano: false,
}
const response = (input: unknown) =>
  Response.json({ content: [{ type: "tool_use", name: "clasificar", input }] })
it("valida datos y no usa texto libre ni permisos inferidos por el modelo", async () => {
  const mock = vi.fn().mockResolvedValueOnce(response(tool))
  vi.stubGlobal("fetch", mock)
  const result = await decidir({ ...job, state: { paso: "nombre" } }, env)
  expect(result).toMatchObject({
    op: "estado",
    state: { paso: "cantidad", perfil: tool.datos_extraidos },
  })
  expect(JSON.stringify(result)).not.toContain(tool.respuesta)
  expect(extraido.safeParse({ ...tool, datos_extraidos: { cantidad: -1 } }).success).toBe(
    false,
  )
  expect(mock.mock.calls[0][0]).toBe("https://api.anthropic.com/v1/messages")
})
it("escala ante el tercer error, reclamos y pedidos humanos", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValueOnce(response({ ...tool, intencion: "confuso" })),
  )
  expect(await decidir({ ...job, state: { paso: "cantidad", fallos: 2 } }, env)).toEqual({
    op: "escalar",
  })
  for (const text of ["una persona por favor", "facturación", "reclamo", "idiota"])
    expect(await decidir({ ...job, text }, env)).toEqual({ op: "escalar" })
})
it("no responde a una baja ni a un lead pausado", async () => {
  const fetcher = vi.fn(),
    rpc = vi.fn()
  vi.stubGlobal("fetch", fetcher)
  for (const text of ["STOP", "No", "no quiero recibir más mensajes", "no me escribas"])
    expect(baja(text)).toBe(true)
  await procesar({ ...job, text: "no me contacten" }, env, rpc)
  expect(rpc).toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "baja" }))
  await procesar({ ...job, enabled: false }, env, rpc)
  expect(fetcher).not.toHaveBeenCalled()
})
it("Graph revalida permiso antes de reintentar y respeta el backoff", async () => {
  vi.useFakeTimers()
  const mock = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(Response.json({ messages: [{ id: "saliente" }] }))
  vi.stubGlobal("fetch", mock)
  const permiso = vi.fn().mockResolvedValue(true)
  const promise = enviar({ ...job, at: Date.now() }, "Hola", env, permiso)
  await vi.advanceTimersByTimeAsync(1100)
  expect(await promise).toBe("saliente")
  expect(permiso).toHaveBeenCalledTimes(2)
  expect(mock.mock.calls[0][0]).toMatch(/^https:\/\/graph.facebook.com\/.*\/messages$/)
})
it("completa la prueba con consentimiento y confirmación separados sin usar la respuesta libre", async () => {
  const valores = [
    {},
    { nombre: "Sol", localidad: "Córdoba" },
    { cantidad: 2 },
    { canales: "WhatsApp" },
    { calendario: "planilla" },
    { tipos: [{ nombre: "Doble", cantidad: 2, capacidad: 2, precio: 70000 }] },
    { servicios: "Pileta" },
    { ingreso: "15:00" },
    { salida: "10:00" },
    { cancelacion: "Flexible" },
  ]
  const mock = vi.fn()
  for (const datos_extraidos of valores)
    mock.mockResolvedValueOnce(response({ ...tool, datos_extraidos }))
  vi.stubGlobal("fetch", mock)
  let state: Job["state"] = {}
  for (const text of [
    "Hola",
    "Sol, Córdoba",
    "2",
    "WhatsApp",
    "planilla",
    "acepto la prueba y autorizo datos y fotos",
    "prueba@example.test",
    "dos dobles de 70000",
    "Pileta",
    "15",
    "10",
    "Flexible",
    "LISTO",
  ]) {
    const a = await decidir({ ...job, state, text }, env)
    if (a.op !== "estado") throw Error("Se interrumpió la calificación")
    state = a.state
    expect(a.reply).not.toContain(tool.respuesta)
  }
  expect(state.paso).toBe("confirmar")
  expect(
    await decidir({ ...job, state, text: "Confirmo crear mi cuenta" }, env),
  ).toMatchObject({ op: "alta", perfil: { cantidad: 2, email: "prueba@example.test" } })
  expect(mock).toHaveBeenCalledTimes(valores.length)
})

it.each(["brevo", "resend"])(
  "deriva a Fer por %s con la misma clave al reintentar",
  async (provider) => {
    vi.useFakeTimers()
    const id = crypto.randomUUID()
    const lead = crypto.randomUUID()
    const config: Record<string, string> = {
      EMAIL_PROVIDER: provider,
      FER_EMAIL: "fer@example.test",
      APP_URL: "https://example.test",
      [provider.toUpperCase() + "_API_KEY"]: crypto.randomUUID(),
      [provider.toUpperCase() + "_FROM"]: "avisos@example.test",
    }
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(new Response())
    vi.stubGlobal("fetch", fetcher)
    const done = procesar(
      { ...job, id, limited: true },
      (name) => config[name],
      vi.fn().mockResolvedValue(lead),
    )
    await vi.runAllTimersAsync()
    await done
    expect(fetcher).toHaveBeenCalledTimes(2)
    for (const [url, init] of fetcher.mock.calls) {
      const body = JSON.parse(init.body)
      expect(body.textContent ?? body.text).toContain("/admin/leads?id=" + lead)
      if (provider === "brevo") {
        expect(url).toBe("https://api.brevo.com/v3/smtp/email")
        expect(body.headers.idempotencyKey).toBe(id)
        expect(body.to).toEqual([{ email: config.FER_EMAIL }])
      } else {
        expect(url).toBe("https://api.resend.com/emails")
        expect(init.headers["Idempotency-Key"]).toBe("lead-" + id)
        expect(body.to).toEqual([config.FER_EMAIL])
      }
    }
  },
)

it.each(["claude-sonnet-5-5", "otro-modelo"])(
  "clasifica sin forzar la herramienta en %s",
  async (model) => {
    const mock = vi.fn().mockResolvedValue(response(tool))
    vi.stubGlobal("fetch", mock)
    expect(
      await interpretar("Hola", "nombre", (name) =>
        name === "ANTHROPIC_MODEL" ? model : env(),
      ),
    ).toEqual(tool)
    const body = JSON.parse(mock.mock.calls[0][1].body)
    expect(body.model).toBe(model)
    expect(body.tool_choice).toEqual({ type: "auto" })
    expect(body.system).toContain(
      "Respondé siempre llamando a la herramienta clasificar, sin texto adicional.",
    )
  },
)

it("rechaza texto libre y llamadas a otras herramientas y deriva a Fer", async () => {
  const invalid = () =>
    Response.json({
      content: [
        { type: "text", text: "Hola" },
        { type: "tool_use", name: "otra", input: tool },
      ],
    })
  vi.stubGlobal("fetch", vi.fn().mockImplementation(invalid))
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  await expect(interpretar("Hola", "nombre", env)).rejects.toThrow("no llamó a clasificar")
  const rpc = vi.fn()
  await procesar({ ...job, at: Date.now() }, env, rpc)
  expect(rpc).toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
  expect(log).toHaveBeenCalledWith("procesar:", "Anthropic no llamó a clasificar")
})

it("registra estado y motivo sin credenciales, URL ni datos del lead", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const key = env(),
    token = env(),
    privateText = "Residencia privada"
  const config = (name: string) =>
    name === "ANTHROPIC_API_KEY"
      ? key
      : name === "SUPABASE_URL"
        ? "https://db.example.test"
        : token
  const reason = 'tool_choice: type "tool" and "any" are not supported for this model.'
  const echo = [key, token, job.phone, privateText].join(" ")
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json(
          { error: { type: "invalid_request_error", message: reason + echo } },
          { status: 400 },
        ),
      )
      .mockResolvedValueOnce(
        Response.json(
          {
            error: {
              code: 190,
              message: "Invalid OAuth access token " + echo,
              error_data: { details: echo },
            },
          },
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(new Response(echo, { status: 403 }))
      .mockRejectedValueOnce(new Error(echo)),
  )
  const current = { ...job, at: Date.now(), text: privateText }
  await procesar(current, config, vi.fn())
  expect(log).toHaveBeenCalledWith("Anthropic", 400, expect.stringContaining("tool_choice"))
  expect(log).toHaveBeenCalledWith("procesar:", "Anthropic HTTP 400")
  await expect(enviar(current, "Hola", config, async () => true)).rejects.toThrow()
  expect(log).toHaveBeenCalledWith("Meta", 401, expect.stringContaining("190"))
  await expect(backend(config)("/private?token=" + token, "")).rejects.toMatchObject({
    message: "db.example.test HTTP 403",
  })
  await procesar(current, config, vi.fn())
  expect(log).toHaveBeenCalledWith("procesar:", "Error interno del bot")
  for (const value of [key, token, job.phone, privateText])
    expect(JSON.stringify(log.mock.calls)).not.toContain(value)
})
