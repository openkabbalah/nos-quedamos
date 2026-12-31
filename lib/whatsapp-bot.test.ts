import { beneficio } from "../supabase/functions/whatsapp-bot/flow"
import { conocimiento, demo } from "../supabase/functions/whatsapp-bot/conocimiento"
import { prices } from "./plan"
import { afterEach, expect, it, vi } from "vitest"
import {
  mensajeDePrueba,
  nombreDePrueba,
} from "../supabase/functions/whatsapp-bot/reserva-prueba"
import { eventos, handle, firmado } from "../supabase/functions/whatsapp-bot/webhook"
import {
  baja,
  decidir,
  extraido,
  interpretar,
  type Job,
} from "../supabase/functions/whatsapp-bot/flow"
import { contenido, parametros } from "../supabase/functions/whatsapp-bot/templates"
import {
  avisarFer,
  avisarWhatsApp,
  backend,
  enviar,
  enviarPlantilla,
  procesar,
  drain,
  recordar,
} from "../supabase/functions/whatsapp-bot/service"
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
  acepta: false,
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
    state: { paso: "email", perfil: tool.datos_extraidos },
  })
  expect(JSON.stringify(result)).not.toContain(tool.respuesta)
  expect(extraido.safeParse({ ...tool, datos_extraidos: { cantidad: -1 } }).success).toBe(
    false,
  )
  expect(mock.mock.calls[0][0]).toBe("https://api.anthropic.com/v1/messages")
})
it("escala ante el segundo error, reclamos y pedidos humanos", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValueOnce(response({ ...tool, intencion: "confuso" })),
  )
  expect(await decidir({ ...job, state: { paso: "tipos", fallos: 1 } }, env)).toMatchObject({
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
it.each(["90.000", "$90 mil", "90000"])(
  "arma el borrador con varios datos, precio %s y una sola confirmación",
  async (precio) => {
    const datos_extraidos = {
      ...tool.datos_extraidos,
      email: "sol@example.test",
      cantidad: 9,
      tipos: [
        { nombre: "Doble", cantidad: 2, capacidad: 2, precio },
        { nombre: "Triple", cantidad: 1, capacidad: 3, precio: 100000 },
      ],
    }
    const aceptar = { ...tool, datos_extraidos: {}, acepta: true }
    const mock = vi
      .fn()
      .mockResolvedValueOnce(response({ ...tool, datos_extraidos, acepta: true }))
      .mockResolvedValueOnce(response(aceptar))
      .mockResolvedValueOnce(response(aceptar))
    vi.stubGlobal("fetch", mock)
    let state: Job["state"] = {}
    for (const [text, paso] of [
      [
        "Sol, Córdoba, sol@example.test, dos dobles a " + precio + " y una triple a 100000",
        "fotos",
      ],
      ["LISTO", "fotos"],
      ["LISTO", "confirmar"],
    ]) {
      const a = await decidir({ ...job, state, text }, env)
      if (a.op !== "estado") throw Error("Faltó respuesta")
      expect(a.state.paso).toBe(paso)
      if (paso === "confirmar") expect(a.reply).toContain("enlaces públicos")
      if (paso === "confirmar") expect(a.reply).toContain("3 unidades")
      state = a.state
    }
    expect(await decidir({ ...job, state, text: "Dale" }, env)).toMatchObject({
      op: "alta",
      perfil: {
        cantidad: 3,
        ingreso: "14:00",
        salida: "10:00",
        tipos: [{ precio: 90000 }, { precio: 100000 }],
      },
    })
  },
)
it("responde sobre precios a mitad del flujo sin avanzar y envía solo dieciséis mensajes", async () => {
  const respuesta = "Base cuesta $49.000 por mes. Cuando quieras, ¿me pasás tu correo?"
  const mock = vi
    .fn()
    .mockResolvedValue(
      response({ ...tool, intencion: "pregunta_venta", respuesta, datos_extraidos: {} }),
    )
  vi.stubGlobal("fetch", mock)
  const history = Array.from({ length: 20 }, (_, i) => ({
    direccion: "in" as const,
    texto: String(i),
  }))
  const state = { paso: "email" as const, perfil: tool.datos_extraidos }
  expect(
    await decidir(
      { ...job, state, history, text: "¿Cuánto cuesta? ¿Tiene Mercado Pago?" },
      env,
    ),
  ).toMatchObject({ op: "estado", reply: respuesta + "\n\n" + beneficio, state })
  const body = JSON.parse(mock.mock.calls[0][1].body)
  expect(JSON.parse(body.messages[0].content)).toMatchObject({
    perfil: state.perfil,
    faltantes: ["email", "tipos"],
    historial: history.slice(-16),
  })
  expect(body.system).toContain("$79.000")
})
it("consulta a Fer fuera de la base y responde ventas antes del perfil", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      response({
        ...tool,
        intencion: "pregunta_venta",
        datos_extraidos: {},
        respuesta: "Probás 15 días gratis.",
      }),
    )
    .mockResolvedValueOnce(
      response({ ...tool, intencion: "pregunta_venta", escalar_a_humano: true }),
    )
  vi.stubGlobal("fetch", mock)
  expect(await decidir({ ...job, text: "¿Cuánto dura la prueba?" }, env)).toMatchObject({
    reply: expect.stringContaining("15 días"),
  })
  expect(await decidir({ ...job, text: "¿Puedo integrar mi ERP?" }, env)).toMatchObject({
    op: "escalar",
    reply: "¡Buena pregunta! Lo consulto con Fer.",
  })
})
it("aclara una ambigüedad y deriva al segundo fallo", async () => {
  const duda = "¿Los $90.000 son por noche?"
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockImplementation(() =>
        response({ ...tool, intencion: "confuso", datos_extraidos: {}, respuesta: duda }),
      ),
  )
  const a = await decidir({ ...job, state: { paso: "tipos" } }, env)
  if (a.op !== "estado") throw Error("Faltó pregunta")
  expect(a.reply).toBe(duda)
  expect(await decidir({ ...job, state: a.state }, env)).toMatchObject({ op: "escalar" })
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
      vi.fn().mockImplementation((_name, args) => (args.op === "escalar" ? lead : null)),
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

it("conserva tipos parciales y exige reconfirmar si cambia el email", async () => {
  const mock = vi.fn()
  for (const datos_extraidos of [
    { tipos: [{ nombre: "Doble", cantidad: 2 }] },
    { tipos: [{ capacidad: 2, precio: "90.000" }] },
    { email: "nuevo@example.test" },
  ])
    mock.mockResolvedValueOnce(response({ ...tool, datos_extraidos, acepta: true }))
  vi.stubGlobal("fetch", mock)
  let state: Job["state"] = {
    paso: "tipos",
    perfil: { ...tool.datos_extraidos, email: "sol@example.test" },
  }
  for (const [text, paso] of [
    ["dos dobles", "tipos"],
    ["dos personas $90 mil", "fotos"],
    ["LISTO", "fotos"],
    ["LISTO", "confirmar"],
    ["Sí, pero usá nuevo@example.test", "confirmar"],
  ]) {
    const a = await decidir({ ...job, state, text }, env)
    if (a.op !== "estado") throw Error("Se omitió la revisión")
    expect(a.state.paso).toBe(paso)
    if (paso === "tipos") expect(a.reply).toContain("capacidad y precio")
    state = a.state
  }
  expect(state.perfil?.email).toBe("nuevo@example.test")
})

it.each(["quiero hablar con alguien", "¿HAY ALGUIEN?", "Con Fér"])(
  "deriva sin consultar al modelo: %s",
  async (text) => {
    const mock = vi.fn()
    vi.stubGlobal("fetch", mock)
    expect(await decidir({ ...job, text }, env)).toEqual({ op: "escalar" })
    expect(mock).not.toHaveBeenCalled()
  },
)

it.each([
  ["local", "5493530001234", "+54 9 353 000-1234"],
  ["internacional", "14155550123", "+14155550123"],
  ["ausente", "", ""],
  ["inválido", "+5493530001234", ""],
  ["corto", "123", ""],
  ["prefijo inválido", "0000000000", ""],
])("ofrece el contacto con número %s", async (modo, numero, esperado) => {
  const config = (key: string) => {
    if (key !== "FER_WHATSAPP") return env()
    if (modo === "ausente") throw Error("Falta configuración")
    return numero
  }
  const mock = vi.fn().mockResolvedValue(Response.json({ messages: [{ id: "out" }] }))
  vi.stubGlobal("fetch", mock)
  const rpc = vi
    .fn()
    .mockImplementation((_name, args) => (args.op === "permiso" ? true : null))
  await procesar({ ...job, at: Date.now(), text: "Quiero hablar con alguien" }, config, rpc)
  expect(mock).toHaveBeenCalledTimes(1)
  const message = JSON.parse(mock.mock.calls[0][1].body).text.body
  expect(message).toBe(
    "Te paso con Fer para que te ayude personalmente." +
      (esperado ? ` Podés escribirle directo a Fer al ${esperado}.` : ""),
  )
  expect(message).not.toMatch(/wa\.me|https?:/i)
  expect(rpc).toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
  if (esperado) expect(JSON.stringify(rpc.mock.calls)).not.toContain(esperado)
  if (numero) expect(JSON.stringify(rpc.mock.calls)).not.toContain(numero)
})

it("envía un único aviso posterior y respeta las 12 h y la baja", async () => {
  const state: Job["state"] = { derivacion: new Date(Date.now() - 1000).toISOString() }
  const mock = vi.fn().mockResolvedValue(Response.json({ messages: [{ id: "out" }] }))
  vi.stubGlobal("fetch", mock)
  const rpc = vi.fn().mockImplementation((_name, args) => {
    if (args.op === "permiso_aviso" && !state.aviso) {
      state.aviso = args.mid
      return true
    }
    return null
  })
  const paused = { ...job, at: Date.now(), enabled: false, state, text: "¿Hay alguien?" }
  await procesar({ ...paused, text: "BAJA" }, env, rpc)
  await procesar(
    { ...paused, state: { derivacion: new Date(Date.now() - 13 * 3600000).toISOString() } },
    env,
    rpc,
  )
  expect(mock).not.toHaveBeenCalled()
  for (const id of ["primero", "segundo"])
    await procesar({ ...paused, id }, () => "2".repeat(11), rpc)
  expect(mock).toHaveBeenCalledTimes(1)
  expect(JSON.parse(mock.mock.calls[0][1].body).text.body).toBe(
    "Fer ya recibió tu mensaje y te responde a la brevedad. Si preferís, escribile directo al +22222222222.",
  )
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("22222222222")
  expect(rpc).not.toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
})

it("conserva el motivo de la consulta y deriva aun si falla Graph", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      response({ ...tool, intencion: "pregunta_venta", escalar_a_humano: true }),
    )
    .mockRejectedValueOnce(new Error("red"))
  vi.stubGlobal("fetch", mock)
  vi.spyOn(console, "error").mockImplementation(() => {})
  const rpc = vi
    .fn()
    .mockImplementation((_name, args) => (args.op === "permiso" ? true : null))
  await procesar({ ...job, text: "¿Funciona con mi ERP?", at: Date.now() }, env, rpc)
  expect(JSON.parse(mock.mock.calls[1][1].body).text.body).toMatch(
    /^¡Buena pregunta! Lo consulto con Fer\./,
  )
  expect(rpc).toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
})

it.each(["¿Me pasás la demo?", "Quiero un ejemplo", "¿Cómo se ve?"])(
  "muestra Alma Calma sin escalar: %s",
  async (text) => {
    const fetcher = vi.fn()
    vi.stubGlobal("fetch", fetcher)
    const a = await decidir({ ...job, text }, env)
    expect(a).toMatchObject({
      op: "estado",
      reply: expect.stringContaining("https://nosquedamos.com.ar/alma-calma"),
    })
    expect(fetcher).not.toHaveBeenCalled()
  },
)

it("contesta sin pedir permisos antes del resumen", async () => {
  const venta = {
    ...tool,
    intencion: "pregunta_venta",
    datos_extraidos: {},
    respuesta: "Base cuesta $49.000. ¿Aceptás que usemos tus datos y fotos?",
  }
  const mock = vi.fn()
  for (const item of [tool, venta, venta]) mock.mockResolvedValueOnce(response(item))
  vi.stubGlobal("fetch", mock)
  let state: Job["state"] = {}
  const replies: string[] = []
  for (const text of ["Sol Córdoba", "¿Precio?", "¿Cómo se ve?", "¿Precio?"]) {
    const a = await decidir({ ...job, state, text }, env)
    if (a.op !== "estado") throw Error("Se interrumpió la charla")
    state = a.state
    replies.push(a.reply)
  }
  expect(replies[0]).toContain("email")
  expect(replies[1]).toBe("Base cuesta $49.000.\n\n" + beneficio)
  expect(replies[2]).toContain("alma-calma")
  expect(state.paso).toBe("email")
  expect(replies.join(" ")).not.toMatch(/aceptás|autorizás/i)
})

it("espera la ventana y contesta una vez al lote con nombre y localidad", async () => {
  vi.useFakeTimers()
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(
      response({
        ...tool,
        datos_extraidos: { nombre: "Sensaciones serranas", localidad: "Casa grande" },
      }),
    )
    .mockResolvedValueOnce(Response.json({ messages: [{ id: "salida" }] }))
  vi.stubGlobal("fetch", fetcher)
  const text = "Sensaciones serranas\nCasa grande"
  const rpc = vi
    .fn()
    .mockResolvedValueOnce({ ...job, text, at: Date.now() })
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(true)
    .mockResolvedValueOnce(null)
  const task = drain(env, rpc)
  await vi.advanceTimersByTimeAsync(4000)
  expect(fetcher).not.toHaveBeenCalled()
  await vi.advanceTimersByTimeAsync(200)
  await task
  expect(fetcher).toHaveBeenCalledTimes(2)
  expect(
    JSON.parse(JSON.parse(fetcher.mock.calls[0][1].body).messages[0].content).mensaje,
  ).toBe(text)
  expect(JSON.parse(fetcher.mock.calls[1][1].body).text.body).toContain("email")
  expect(rpc.mock.calls.filter(([, args]) => args.op === "enviado")).toHaveLength(1)
})

it.each([
  [12, 3, 1],
  [11, 3, 1],
  [0, 3, 0],
  [15, 21, 1],
  [15, 0.25, 0],
  [15, 24, 0],
])("recordatorio a las %i UTC, tras %i horas", async (hour, age, count) => {
  vi.useFakeTimers()
  vi.setSystemTime(Date.UTC(2026, 11, 21, hour))
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ messages: [{ id: "salida" }] }))
  vi.stubGlobal("fetch", fetcher)
  const rpc = vi
    .fn()
    .mockResolvedValueOnce({
      ...job,
      at: Date.now() - age * 3600000,
      hasta: hour === 0 ? Date.now() : Date.now() + 60000,
      paso: "nombre",
    })
    .mockResolvedValue(null)
  await recordar(env, rpc)
  await recordar(env, rpc)
  expect(fetcher).toHaveBeenCalledTimes(count)
  if (count)
    expect(rpc).toHaveBeenCalledWith(
      "wa_resultado_recordatorio",
      expect.objectContaining({ externo: "salida" }),
    )
})

it("sin recontacto posible deja la atención a Fer y no llama a Meta", async () => {
  const fetcher = vi.fn()
  vi.stubGlobal("fetch", fetcher)
  const rpc = vi.fn().mockResolvedValueOnce({ manual: true })
  expect(await recordar(env, rpc)).toBe(true)
  expect(fetcher).not.toHaveBeenCalled()
  expect(rpc).toHaveBeenCalledTimes(1)
})

const murano = "Murano Resort y esta en Capao da Canoa Brasil"
const brasil = { nombre: "Murano Resort", localidad: "Capao da Canoa, Brasil" }

it.each([
  [murano, brasil],
  [
    "Posada Azul y está en Punta del Este Uruguay",
    { nombre: "Posada Azul", localidad: "Punta del Este, Uruguay" },
  ],
  [
    "Hostal Sol y está en San José Costa Rica",
    { nombre: "Hostal Sol", localidad: "San José, Costa Rica" },
  ],
  [
    "Los Pinos y está en Villa Carlos Paz",
    { nombre: "Los Pinos", localidad: "Villa Carlos Paz" },
  ],
] as const)("califica sin depender del modelo: %s", async (text, perfil) => {
  const fetcher = vi.fn().mockRejectedValue(new Error("sin conexión"))
  vi.stubGlobal("fetch", fetcher)
  const a = await decidir(
    {
      ...job,
      text,
      state: { paso: "nombre", perfil: {} },
      history: [{ direccion: "out", texto: "¿Cómo se llama tu alojamiento y dónde está?" }],
    },
    env,
  )
  expect(a).toMatchObject({
    op: "estado",
    state: { paso: "email", perfil },
    reply: expect.stringContaining("email"),
  })
  expect(fetcher).not.toHaveBeenCalled()
})

it.each(["confuso", "desconocida", "consulta_producto"])(
  "recupera datos explícitos aunque el modelo diga %s",
  async (intencion) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          response({ ...tool, intencion, escalar_a_humano: true, datos_extraidos: brasil }),
        ),
    )
    expect(
      await decidir(
        { ...job, text: "Murano Resort, Capao da Canoa, Brasil", state: { paso: "nombre" } },
        env,
      ),
    ).toMatchObject({ op: "estado", state: { perfil: brasil, paso: "email" } })
  },
)

it.each([
  "¿Cómo cobro la seña en Brasil?",
  "¿Puedo usar reales?",
  "¿Cómo facturan?",
  "¿En qué moneda se cobra?",
  "¿Puedo integrar mi ERP?",
])("deriva con el teléfono solo en el envío: %s", async (text) => {
  const mock = vi.fn().mockImplementation(async (url: string) =>
    url.includes("anthropic.com")
      ? response({
          ...tool,
          intencion: "desconocida",
          escalar_a_humano: true,
          datos_extraidos: {},
        })
      : Response.json({ messages: [{ id: "ok" }] }),
  )
  vi.stubGlobal("fetch", mock)
  const rpc = vi
    .fn()
    .mockImplementation((_name, args) => (args.op === "permiso" ? true : null))
  await procesar(
    { ...job, text, at: Date.now(), state: { paso: "email", perfil: brasil } },
    (key) => (key === "FER_WHATSAPP" ? "5493530001234" : env()),
    rpc,
  )
  const msg = JSON.parse(mock.mock.calls.at(-1)?.[1].body).text.body
  expect(msg).toMatch(/(?:Te paso con Fer|Lo consulto con Fer).*\+54 9 353 000-1234\.$/)
  expect(msg).not.toContain("wa.me")
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("000-1234")
  expect(rpc).toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
  if (!text.includes("ERP")) expect(mock).toHaveBeenCalledTimes(1)
})

it("guarda el perfil de Brasil 22 minutos después del saludo y sigue sin derivar", async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({ messages: [{ id: "ok" }] }))
  vi.stubGlobal("fetch", fetcher)
  const rpc = vi.fn().mockResolvedValue(true)
  await procesar(
    {
      ...job,
      at: Date.now() - 22 * 60000,
      text: murano,
      state: { paso: "nombre", perfil: {} },
    },
    env,
    rpc,
  )
  expect(rpc).toHaveBeenCalledWith(
    "wa_accion",
    expect.objectContaining({
      op: "estado",
      data: expect.objectContaining({ perfil: brasil, paso: "email" }),
    }),
  )
  expect(rpc).not.toHaveBeenCalledWith("wa_accion", expect.objectContaining({ op: "escalar" }))
  expect(fetcher).toHaveBeenCalledTimes(1)
  expect(JSON.parse(fetcher.mock.calls[0][1].body).text.body).not.toContain("¡Buena pregunta!")
})

it("una falla del modelo deriva con contacto sin atribuirle una pregunta al lead", async () => {
  const fetcher = vi
    .fn()
    .mockRejectedValueOnce(new Error("error"))
    .mockResolvedValueOnce(Response.json({ messages: [{ id: "ok" }] }))
  vi.stubGlobal("fetch", fetcher)
  vi.spyOn(console, "error").mockImplementation(() => {})
  const rpc = vi
    .fn()
    .mockImplementation((_name, args) => (args.op === "permiso" ? true : null))
  await procesar(
    { ...job, text: "Nuestra posada se llama Sol", state: { paso: "nombre" }, at: Date.now() },
    (key) => (key === "FER_WHATSAPP" ? "5493530001234" : env()),
    rpc,
  )
  expect(JSON.parse(fetcher.mock.calls[1][1].body).text.body).toBe(
    "Te paso con Fer para que te ayude personalmente. Podés escribirle directo a Fer al +54 9 353 000-1234.",
  )
})

const habilitado = (k: string) => (k === "WA_PLANTILLAS" ? "1" : env())
const hasta = Date.parse("2027-01-04T21:00:00-03:00")
const turno = {
  id: crypto.randomUUID(),
  phone: job.phone,
  at: hasta - 48 * 3600000,
  hasta,
  nombre: "seguimiento_prueba",
  nombre_contacto: "  Carlos Alberto ",
  nombre_alojamiento: "Cabañas\n del     Valle",
  trial_fin: "2027-01-15",
}

it("sin interruptor, baja o derivación no envía plantillas", async () => {
  const rpc = vi.fn().mockResolvedValue(null)
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  await enviarPlantilla(() => {
    throw Error()
  }, rpc)
  await enviarPlantilla(() => "0", rpc)
  expect(rpc).not.toHaveBeenCalled()
  await enviarPlantilla(habilitado, rpc)
  expect(rpc).toHaveBeenCalledOnce()
  expect(fetch).not.toHaveBeenCalled()
})

it.each(["alta_incompleta", "seguimiento_prueba", "prueba_por_vencer"])(
  "envía una sola vez %s y registra wamid",
  async (nombre) => {
    vi.spyOn(Date, "now").mockReturnValue(hasta - 13 * 3600000)
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ ...turno, nombre })
      .mockResolvedValue(null)
    const fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ messages: [{ id: "wamid.test" }] }))
    vi.stubGlobal("fetch", fetch)
    await enviarPlantilla(habilitado, rpc)
    await enviarPlantilla(habilitado, rpc)
    expect(fetch).toHaveBeenCalledOnce()
    expect(fetch.mock.calls[0][1].redirect).toBe("error")
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toMatchObject({
      type: "template",
      template: {
        name: nombre,
        language: { code: "es_AR" },
        components: [
          {
            type: "body",
            parameters:
              nombre === "alta_incompleta"
                ? [{ type: "text", text: "Carlos" }]
                : [
                    { type: "text", text: "Carlos" },
                    {
                      type: "text",
                      text:
                        nombre === "seguimiento_prueba" ? "Cabañas del Valle" : "15 de enero",
                    },
                  ],
          },
        ],
      },
    })
    expect(rpc).toHaveBeenCalledWith("wa_resultado_plantilla", {
      intento: turno.id,
      externo: "wamid.test",
      codigo: null,
    })
  },
)

it.each([hasta, hasta - 13 * 3600000 - 1, hasta - 3600000])(
  "controla horario y ventana antes de enviar (%#)",
  async (now) => {
    vi.spyOn(Date, "now").mockReturnValue(now)
    vi.spyOn(console, "error").mockImplementation(() => {})
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    await enviarPlantilla(
      habilitado,
      vi.fn().mockResolvedValueOnce({
        ...turno,
        at: now - (now === hasta - 3600000 ? 24 : 48) * 3600000,
      }),
    )
    expect(fetch).not.toHaveBeenCalled()
  },
)

it("Meta rechaza la plantilla y queda para revisión sin reintentar ni exponer datos", async () => {
  vi.spyOn(Date, "now").mockReturnValue(hasta - 3600000)
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const rpc = vi.fn().mockResolvedValueOnce(turno).mockResolvedValue(null)
  const fetch = vi
    .fn()
    .mockResolvedValue(
      Response.json({ error: { code: 132001, message: "privado" } }, { status: 400 }),
    )
  vi.stubGlobal("fetch", fetch)
  await enviarPlantilla(habilitado, rpc)
  expect(fetch).toHaveBeenCalledOnce()
  expect(rpc).toHaveBeenLastCalledWith("wa_resultado_plantilla", {
    intento: turno.id,
    externo: null,
    codigo: 132001,
  })
  expect(log.mock.calls).toEqual([["Plantilla sin confirmar, revisión manual", 132001]])
})

const ficha = {
  ...tool.datos_extraidos,
  email: "sol@example.test",
  cantidad: 1,
  tipos: [{ nombre: "Doble", cantidad: 1, capacidad: 2, precio: 250000 }],
}
it.each([
  "ok",
  "OK, GRÁCIAS!!!",
  "Dale dale",
  "¡Perfectooo!",
  "Genial",
  "Listo gracias",
  "👍👍",
  "Muchas gracias",
])("cierra una vez sin derivar: %s", async (text) => {
  const a = await decidir({ ...job, text, state: { paso: "listo" } }, env)
  if (a.op !== "estado") throw Error("Cierre omitido")
  expect(a.reply).toBe("¡Un placer! Cualquier duda, escribime por acá.")
  const rpc = vi.fn()
  await procesar({ ...job, state: a.state, text: "Graciasss" }, env, rpc)
  expect(rpc.mock.calls.map(([, data]) => data.op)).toEqual(["fin"])
  expect(
    await decidir({ ...job, state: a.state, text: "Gracias, ¿cómo publico?" }, env),
  ).toEqual({ op: "escalar" })
})
it("completa dos tipos en orden y pide solo el precio faltante", async () => {
  const a = await decidir(
    {
      ...job,
      state: {
        paso: "tipos",
        perfil: { ...ficha, tipos: [{ nombre: "Casa", precio: 450000 }, { nombre: "Loft" }] },
      },
      text: "1 de hasta 8 personas y 1 de hasta 4",
    },
    env,
  )
  expect(a).toMatchObject({
    state: {
      perfil: {
        cantidad: 2,
        tipos: [
          { nombre: "Casa", cantidad: 1, capacidad: 8 },
          { nombre: "Loft", cantidad: 1, capacidad: 4 },
        ],
      },
    },
    reply: expect.stringContaining("Loft: precio por noche"),
  })
  if (a.op === "estado") expect(a.reply).not.toMatch(/Casa|capacidad|cantidad/)
})
it("advierte una sola vez y permite continuar sin fotos o agregarlas", async () => {
  const a = await decidir(
    { ...job, state: { paso: "fotos", perfil: ficha }, text: "LISTO" },
    env,
  )
  if (a.op !== "estado") throw Error("Falta aviso")
  expect(a.reply).toBe(
    "Tu borrador no tiene fotos. Sin fotos cuesta mucho que te reserven, ¿querés sumar al menos 3?",
  )
  for (const text of ["LISTO", "No"]) {
    const b = await decidir({ ...job, state: a.state, text }, env)
    expect(b).toMatchObject({
      state: { paso: "confirmar", resumen: true },
      reply: expect.stringContaining("0 fotos"),
    })
  }
  expect(
    await decidir({ ...job, state: a.state, text: "LISTO", medias: ["1", "2", "3"] }, env),
  ).toMatchObject({ reply: expect.stringContaining("3 fotos") })
  expect(await decidir({ ...job, state: a.state, text: "no me interesa" }, env)).toEqual({
    op: "baja",
  })
})
it("solo da de alta después del resumen y manda una única bienvenida con el acceso", async () => {
  const mock = vi
    .fn()
    .mockImplementation(async (url: string) =>
      url.includes("anthropic")
        ? response({ ...tool, acepta: true, datos_extraidos: {} })
        : url.includes("invite")
          ? new Response()
          : url.includes("/rest/v1/properties")
            ? Response.json([{ slug: "cabana-sol", status: "active" }])
            : Response.json({ messages: [{ id: "salida" }] }),
    )
  vi.stubGlobal("fetch", mock)
  const a = await decidir(
    { ...job, state: { paso: "confirmar", perfil: ficha }, text: "Sí" },
    env,
  )
  if (a.op !== "estado") throw Error("No debe aceptar un resumen antiguo")
  for (const dato of [
    "Córdoba",
    "1 unidad",
    "250.000",
    "sol@example.test",
    "enlaces públicos",
    "¿La publico?",
    "seña del 20%",
  ])
    expect(a.reply).toContain(dato)
  const rpc = vi.fn().mockResolvedValue(true)
  await procesar({ ...job, state: a.state, text: "Acepto", at: Date.now() }, env, rpc)
  expect(rpc.mock.calls.map(([, data]) => data.op)).toEqual(["alta", "permiso", "enviado"])
  const reply = rpc.mock.calls.at(-1)?.[1].data.texto
  for (const dato of [
    "invitación por mail",
    "spam y promociones",
    "ya está publicada",
    "/cabana-sol",
    "Pro de 15 días",
  ])
    expect(reply).toContain(dato)
  const borrador = await decidir(
    { ...job, state: a.state, text: "Todavía no la publiques" },
    env,
  )
  expect(borrador).toMatchObject({ op: "alta", publicar: false })
})
it.each(["$250.000", "250 mil", "250000 x noche", "250k"])(
  "interpreta %s como tarifa nocturna solicitada",
  async (text) => {
    const a = await decidir(
      {
        ...job,
        text,
        state: {
          paso: "tipos",
          perfil: { ...ficha, tipos: [{ nombre: "Doble", cantidad: 1, capacidad: 2 }] },
        },
      },
      env,
    )
    expect(a).toMatchObject({ state: { paso: "fotos", perfil: ficha } })
  },
)
it("guarda la tarifa por persona sin pedir que la conviertan", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        response({ ...tool, datos_extraidos: { tipos: [{ precio: "250k" }] } }),
      ),
  )
  const a = await decidir(
    { ...job, text: "250k por persona", state: { paso: "tipos", perfil: ficha } },
    env,
  )
  expect(a).toMatchObject({
    state: { perfil: { tipos: [{ precio: 250000, porPersona: true }] } },
  })
})
it("aplica un único precio por persona a todos los tipos sin precio", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response(tool)))
  const tipos = [
    { nombre: "Doble", cantidad: 1, capacidad: 2 },
    { nombre: "Triple", cantidad: 2, capacidad: 3 },
  ]
  const a = await decidir(
    {
      ...job,
      text: "Todas estoy cobrando $ 25000 x persona la noche con desayuno",
      state: { paso: "tipos", perfil: { ...ficha, tipos } },
    },
    env,
  )
  expect(a).toMatchObject({
    state: {
      paso: "fotos",
      perfil: {
        tipos: [
          { precio: 25000, porPersona: true },
          { precio: 25000, porPersona: true },
        ],
      },
    },
  })
})
it("pide corregir el correo y normaliza Perosnal antes de clasificar", async () => {
  const mock = vi.fn().mockResolvedValueOnce(response(tool))
  vi.stubGlobal("fetch", mock)
  expect(
    await decidir({ ...job, text: "ana@gmial.com", state: { paso: "email" } }, env),
  ).toMatchObject({ reply: expect.stringContaining("correo") })
  await decidir({ ...job, text: "Perosnal" }, env)
  expect(JSON.parse(JSON.parse(mock.mock.calls[0][1].body).messages[0].content).mensaje).toBe(
    "Personal",
  )
})
it.each(["alta_incompleta", "seguimiento_prueba"])(
  "retoma el último paso tras %s sin interpretar el sí como permiso",
  async (nombre) => {
    const a = await decidir(
      {
        ...job,
        text: "Sí",
        history: [{ direccion: "out", texto: "Plantilla: " + nombre }],
        state: { paso: "confirmar", resumen: true, perfil: ficha },
      },
      env,
    )
    expect(a).toMatchObject({
      op: "estado",
      reply: expect.stringContaining("enlaces públicos"),
    })
  },
)
it.each(["alta", "espera"])(
  "avisa a Fer por mail una vez por evento de %s",
  async (motivo) => {
    const mock = vi.fn().mockResolvedValue(new Response())
    vi.stubGlobal("fetch", mock)
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        lead: "abc",
        id: "evento",
        motivo,
        nombre: "Sol",
        zona: "Córdoba",
        unidades: 3,
        fotos: 2,
      })
      .mockResolvedValue(null)
    const config = (key: string) => (key === "EMAIL_PROVIDER" ? "brevo" : env())
    expect(await avisarFer(config, rpc)).toBe(true)
    expect(await avisarFer(config, rpc)).toBe(false)
    expect(mock).toHaveBeenCalledTimes(1)
    expect(JSON.parse(mock.mock.calls[0][1].body)).toMatchObject({
      headers: { idempotencyKey: "evento" },
      textContent: expect.stringContaining("Sol · Córdoba · Unidades: 3 · Fotos: 2"),
    })
  },
)
it("documenta costos vigentes, operación, baja y revisión de consultas", async () => {
  for (const price of [prices.base, prices.pro])
    expect(conocimiento).toContain("$" + (price / 100).toLocaleString("es-AR"))
  for (const dato of [
    "15 días",
    "solo lectura",
    "abono es fijo",
    "transferencia",
    "Mercado Pago",
    "iCal",
    "Tarifas",
    "Fotos",
    "renovaciones",
  ])
    expect(conocimiento).toContain(dato)
  expect(baja("¿Cómo puedo darme de baja?")).toBe(false)
  const rpc = vi.fn().mockResolvedValue(null)
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        response({ ...tool, intencion: "desconocida", escalar_a_humano: true }),
      ),
  )
  await procesar({ ...job, text: "¿Se integra con otro ERP?" }, env, rpc)
  expect(rpc).toHaveBeenCalledWith(
    "wa_accion",
    expect.objectContaining({
      op: "escalar",
      data: expect.objectContaining({ revisar: true }),
    }),
  )
})

it("sanea las variables, usa buenas sin contacto y conserva fechas civiles", () => {
  const nombre = "Á".repeat(60)
  expect(
    parametros("seguimiento_prueba", {
      ...turno,
      nombre_contacto: null,
      nombre_alojamiento: "\t" + nombre + "Z",
    }),
  ).toEqual(["buenas", nombre])
  expect(
    parametros("prueba_por_vencer", {
      ...turno,
      nombre_contacto: " \n ",
      trial_fin: "2028-02-29",
    }),
  ).toEqual(["buenas", "29 de febrero"])
  expect(contenido(0, 0, "", "bienvenida")?.template).not.toHaveProperty("components")
})
it.each([
  { nombre: "seguimiento_prueba", nombre_alojamiento: " \r\n " },
  { nombre: "prueba_por_vencer", trial_fin: null },
  { nombre: "prueba_por_vencer", trial_fin: "2027-02-29" },
])("omite sin revisión manual cuando faltan parámetros de $nombre", async (datos) => {
  vi.spyOn(Date, "now").mockReturnValue(hasta - 3600000)
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  const rpc = vi.fn().mockResolvedValueOnce({ ...turno, ...datos })
  await enviarPlantilla(habilitado, rpc)
  expect(fetch).not.toHaveBeenCalled()
  expect(rpc.mock.calls.map(([op]) => op)).toEqual([
    "wa_reservar_plantilla",
    "wa_omitir_plantilla",
  ])
})

it("el alta incompleta no requiere alojamiento ni fecha y saluda sin nombre", () => {
  expect(
    parametros("alta_incompleta", {
      nombre_contacto: null,
      nombre_alojamiento: null,
      trial_fin: null,
    }),
  ).toEqual(["buenas"])
})

it("muestra el ejemplo y el valor antes de pedir datos al llegar del anuncio", async () => {
  const a = await decidir(
    { ...job, text: "¡Hola! Quiero probar Nos Quedamos 15 días gratis" },
    env,
  )
  if (a.op !== "estado") throw Error("Faltó saludo")
  expect(a.reply).toContain(demo + "\n\n¿Cómo se llama tu alojamiento y dónde está?")
  expect(a.reply.split(demo)).toHaveLength(2)
  expect(a.reply).not.toMatch(/aceptás|autorizás|uso estos datos/i)
})
it.each(["nombre", "email", "fotos", "confirmar", "listo"] as const)(
  "manda el ejemplo incluso en %s sin repetir la autorización",
  async (paso) => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    for (const text of [
      "Pasame la demo",
      "¿Es como Booking?",
      "hola\n¿cómo se ve?",
      "un ejemplo",
    ]) {
      const a = await decidir({ ...job, text, state: { paso, perfil: ficha } }, env)
      expect(a).toMatchObject({
        op: "estado",
        state: { paso },
        reply: expect.stringContaining(demo),
      })
      if (a.op === "estado") expect(a.reply).not.toMatch(/aceptás|autorizás|uso estos datos/i)
    }
    expect(fetch).not.toHaveBeenCalled()
  },
)
it("responde la pregunta pendiente sin volver a pedir permiso al confirmar", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      response({
        ...tool,
        datos_extraidos: {},
        intencion: "consulta_producto",
        respuesta: "Es tu motor de reservas. ¿Uso estos datos y fotos?",
      }),
    ),
  )
  expect(
    await decidir(
      { ...job, state: { paso: "confirmar", perfil: ficha, resumen: true }, text: "¿Qué es?" },
      env,
    ),
  ).toMatchObject({ op: "estado", reply: "Es tu motor de reservas." })
})
it.each([
  ["fotos", "LISTO"],
  ["oferta", "fechas libres"],
])("el recordatorio de %s retoma lo pendiente", async (paso, esperado) => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ messages: [{ id: "out" }] }))
  vi.stubGlobal("fetch", fetch)
  const rpc = vi.fn().mockResolvedValueOnce({
    ...job,
    paso,
    at: Date.now() - 7200000,
    hasta: Date.now() + 60000,
  })
  await recordar(env, rpc)
  expect(JSON.parse(fetch.mock.calls[0][1].body).text.body).toContain(esperado)
})
it.each(["nombre", "localidad", "consentir"])(
  "el único recordatorio de %s aporta la demo",
  async (paso) => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ messages: [{ id: "out" }] }))
    vi.stubGlobal("fetch", fetch)
    const rpc = vi.fn().mockResolvedValueOnce({
      ...job,
      paso,
      at: Date.now() - 7200000,
      hasta: Date.now() + 60000,
    })
    await recordar(env, rpc)
    const texto = JSON.parse(fetch.mock.calls[0][1].body).text.body
    if (paso !== "nombre") expect(texto).toContain(demo)
    expect(texto).toContain(
      paso === "nombre"
        ? "sin costo ni compromiso"
        : paso === "localidad"
          ? "precio final"
          : "duda sobre la prueba",
    )
  },
)
const ferEnv = (key: string) =>
  (
    ({
      FER_WHATSAPP: "5493530001234",
      WA_PLANTILLAS: "1",
      WA_AVISO_FER_APROBADA: "1",
      EMAIL_PROVIDER: "brevo",
    }) as Record<string, string>
  )[key] ?? env()
const aviso = {
  consulta: "¿Cómo sincronizo?\nana@example.test",
  nombre: "Sol",
  localidad: "Córdoba",
  paso: "tipos",
  telefono: job.phone,
}
it.each([1, 86400000])(
  "usa la ventana de Fer con antigüedad %i y reserva una vez",
  async (edad) => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ ...aviso, entrada: Date.now() - edad })
      .mockResolvedValue(null)
    const fetch = vi.fn().mockResolvedValue(new Response())
    vi.stubGlobal("fetch", fetch)
    for (let i = 0; i < 2; i++)
      await avisarWhatsApp(ferEnv, rpc, "lead", "origen", "derivacion")
    expect(fetch).toHaveBeenCalledOnce()
    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.to).toBe(ferEnv("FER_WHATSAPP"))
    expect(JSON.stringify(body)).not.toContain("ana@example.test")
    if (edad === 1)
      expect(body.text.body.split("\n")).toEqual([
        "Sol, Córdoba",
        "Consulta: ¿Cómo sincronizo? …",
        "Paso: unidades",
        "Necesita atención personal",
        job.phone,
      ])
    else {
      expect(body.template.name).toBe("aviso_lead_fer")
      expect(body.template.components[0].parameters[4]).toEqual({
        type: "text",
        text: job.phone,
      })
    }
  },
)
it.each(["WA_PLANTILLAS", "WA_AVISO_FER_APROBADA"])(
  "sin %s y sin ventana no escribe a Fer",
  async (key) => {
    const fetch = vi.fn()
    vi.stubGlobal("fetch", fetch)
    await avisarWhatsApp(
      (k) => (k === key ? "0" : ferEnv(k)),
      vi.fn().mockResolvedValue({ ...aviso, entrada: null }),
      "lead",
      "id",
      "espera",
    )
    expect(fetch).not.toHaveBeenCalled()
  },
)
it.each(["graph", "brevo"])(
  "si falla %s el otro canal sigue funcionando sin duplicar",
  async (canal) => {
    vi.useFakeTimers()
    vi.spyOn(console, "error").mockImplementation(() => {})
    const fetch = vi
      .fn()
      .mockImplementation(
        async (url: string) => new Response(null, { status: url.includes(canal) ? 503 : 200 }),
      )
    vi.stubGlobal("fetch", fetch)
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({
        id: "origen",
        lead: "lead",
        motivo: "espera",
        nombre: "Sol",
        zona: "Córdoba",
        unidades: 1,
        fotos: 0,
      })
      .mockResolvedValueOnce({ ...aviso, entrada: Date.now() })
    const done = avisarFer(ferEnv, rpc)
    await vi.runAllTimersAsync()
    await done
    expect(fetch.mock.calls.filter(([url]) => url.includes(canal))).toHaveLength(3)
    expect(fetch.mock.calls.filter(([url]) => !url.includes(canal))).toHaveLength(1)
  },
)

it("solo la entrada firmada de Fer abre su ventana y su chat no llega al modelo", async () => {
  const secreto = env()
  const numero = ferEnv("FER_WHATSAPP")
  const body = JSON.stringify({
    entry: [
      {
        changes: [
          {
            field: "messages",
            value: {
              metadata: { phone_number_id: "id" },
              messages: [
                { from: numero, id: "fer", timestamp: 100, text: { body: "privado" } },
                {
                  from: job.phone.slice(1),
                  id: "cliente",
                  timestamp: 120,
                  text: { body: "hola" },
                },
              ],
            },
          },
        ],
      },
    ],
  })
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secreto),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  const hash = Buffer.from(
    await crypto.subtle.sign("HMAC", key, encoder.encode(body)),
  ).toString("hex")
  const rpc = vi.fn()
  await handle(
    new Request("https://example.test", {
      method: "POST",
      body,
      headers: { "X-Hub-Signature-256": "sha256=" + hash },
    }),
    (k) => (k === "META_APP_SECRET" ? secreto : k === "PHONE_NUMBER_ID" ? "id" : ferEnv(k)),
    rpc,
    vi.fn(),
  )
  expect(rpc).toHaveBeenCalledWith("wa_entrada_fer", { numero: "+" + numero, segundos: 100 })
  expect(rpc).toHaveBeenCalledWith("wa_ingreso", {
    items: [expect.objectContaining({ id: "cliente" })],
  })
  expect(JSON.stringify(rpc.mock.calls)).not.toContain("privado")
})
it("responde la reserva de prueba sin consultar al modelo y sigue el alta", async () => {
  const fetch = vi.fn()
  vi.stubGlobal("fetch", fetch)
  const a = await decidir(
    { ...job, text: "Hola, quiero hacer una reserva de prueba con: Cabañas del Lago" },
    env,
  )
  expect(a).toMatchObject({
    op: "estado",
    state: { paso: "localidad", perfil: { nombre: "Cabañas del Lago" } },
  })
  expect(a.op === "estado" && a.reply).toContain("/prueba?nombre=Caba%C3%B1as%20del%20Lago")
  expect(fetch).not.toHaveBeenCalled()
})
it("limpia el nombre de la prueba y calcula el próximo fin de semana", () => {
  expect(nombreDePrueba("reserva de prueba. Mi alojamiento es: http://x.com *Sol*")).toBe(
    "http x com Sol",
  )
  expect(nombreDePrueba("reserva de prueba")).toBe("")
  expect(nombreDePrueba("quiero reservar")).toBeNull()
  // Viernes 25/12/2026: ofrece el siguiente, no el mismo día.
  expect(mensajeDePrueba("Sol", Date.parse("2026-12-25T15:00:00Z"))).toContain(
    "Del vie 1/1 al dom 3/1",
  )
})

it("no repite el saludo después de la presentación", async () => {
  const { sinSaludo } = await import("../supabase/functions/whatsapp-bot/flow")
  expect(sinSaludo("¡Hola! Base sale $49.000.")).toBe("Base sale $49.000.")
  expect(sinSaludo("Buenas tardes, el abono es mensual.")).toBe("El abono es mensual.")
  expect(sinSaludo("Holanda también vale.")).toBe("Holanda también vale.")
})

it("responde fijo a quien quiere ver cómo funciona", async () => {
  for (const text of [
    "Quiero ver cómo funciona",
    "¿Cómo funciona?",
    "Hola, quiero saber cómo funciona el sistema",
  ]) {
    const a = await decidir({ ...job, state: {}, history: [], text }, env)
    expect(a).toMatchObject({ op: "estado", state: { paso: "nombre" } })
    const { reply } = a as { reply: string }
    expect(reply).toContain("sistema de reservas simple")
    expect(reply).toContain(demo + "\n")
    expect(reply.split(demo)).toHaveLength(2)
    expect(reply.match(/¡Hola!/g)).toHaveLength(1)
  }
})

it.each([
  "Te agradezco, disculpá la molestia",
  "mañana le comento a mi socia y decido",
  "bueno, lo pienso y te aviso",
])("cierra con calidez sin derivar: %s", async (text) => {
  const a = await decidir({ ...job, state: { paso: "nombre" }, text }, env)
  expect(a.op).toBe("estado")
  expect("reply" in a && a.reply).toContain("Cuando quieras retomar")
})

it("pasa a Fer los precios por tramo", async () => {
  const a = await decidir(
    { ...job, state: { paso: "tipos" }, text: "de 1 a 2 $65000, de 3 a 4 $75000" },
    env,
  )
  expect(a.op).toBe("escalar")
})

it("el primer mensaje del anuncio tiene dos versiones y ninguna pide datos", async () => {
  const { primerMensaje, presentacionCorta } =
    await import("../supabase/functions/whatsapp-bot/flow.ts")
  const a = primerMensaje("+5493510000002")
  const b = primerMensaje("+5493510000001")
  expect(b).toBe(presentacionCorta)
  expect(a).not.toBe(b)
  for (const m of [a, b]) {
    expect(m).toMatch(/¿Qué te gustaría saber\?/)
    expect(m).not.toMatch(/¿Cómo se llama/)
  }
})

it("charla sin pedir datos y pide el nombre recién cuando acepta la demo", async () => {
  const modelo = vi.fn().mockResolvedValue(
    Response.json({
      content: [
        {
          type: "tool_use",
          name: "clasificar",
          input: {
            acepta: false,
            datos_extraidos: {},
            respuesta: "¡Claro! Por WhatsApp se juntan muchos mensajes.",
            intencion: "datos",
            escalar_a_humano: false,
          },
        },
      ],
    }),
  )
  vi.stubGlobal("fetch", modelo)
  const base = {
    ...job,
    state: { paso: "nombre" as const },
    history: [{ direccion: "out" as const, texto: "¿Qué te gustaría saber?" }],
  }
  expect(await decidir({ ...base, text: "Las anoto en un cuaderno" }, env)).toMatchObject({
    op: "estado",
    reply: "¡Claro! Por WhatsApp se juntan muchos mensajes.",
    state: { paso: "nombre", fallos: 0 },
  })
  const acepta = await decidir({ ...base, text: "Si dale" }, env)
  expect(acepta).toMatchObject({ op: "estado" })
  expect(acepta.op === "estado" && acepta.reply).toContain("¿Cómo se llama tu alojamiento")
})
