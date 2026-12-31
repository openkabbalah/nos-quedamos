import { validPhoto } from "../_shared/listing-photo.ts"
import { listingTurn } from "./avisos.ts"
import { offerTurn } from "./ofertas.ts"
import { fechasLibres, redactar } from "./redactar.ts"
import { demo } from "./conocimiento.ts"
import { numeroFer, opcional, resumenFer, type DatosAviso } from "./fer.ts"
import { BotError, diagnostic, logFailure } from "./errors.ts"
import { sendNotice } from "../_shared/mail.ts"
import { avisarDueno } from "./dueno.ts"
import {
  sinFotos,
  baja,
  beneficio,
  decidir,
  sinRespuesta,
  type Env,
  type Job,
} from "./flow.ts"
import {
  contenido,
  parametros,
  avisoLead,
  type DatosPlantilla,
  turnoValido,
  type PlantillaPrueba,
} from "./templates.ts"
import type { Rpc } from "./webhook.ts"
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const graph = "https://graph.facebook.com/v25.0/"
const json = { "content-type": "application/json" }
async function request(url: string, init: RequestInit) {
  const r = await fetch(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  })
  if (!r.ok) {
    if (url.includes("/auth/v1/invite?") && r.status === 422) {
      const body = await r
        .clone()
        .json()
        .catch(() => null)
      if (["email_exists", "user_already_exists"].includes(body?.code)) return r
    }
    throw new BotError(new URL(url).host + " HTTP " + r.status)
  }
  return r
}
export function backend(env: Env) {
  return (path: string, body: BodyInit, headers: Record<string, string> = json) => {
    const key = env("SUPABASE_SERVICE_ROLE_KEY")
    return request(env("SUPABASE_URL") + path, {
      method: "POST",
      headers: { ...headers, apikey: key, Authorization: "Bearer " + key },
      body,
    })
  }
}
async function photo(media: string, env: Env, listing = false) {
  const headers = { Authorization: "Bearer " + env("WHATSAPP_TOKEN") }
  if (!/^\d+$/.test(media)) throw new BotError("Referencia inválida")
  const info = await (
    await request(
      graph + media + "?phone_number_id=" + encodeURIComponent(env("PHONE_NUMBER_ID")),
      { headers },
    )
  ).json()
  const url = new URL(info.url)
  if (
    url.protocol !== "https:" ||
    url.hostname !== "lookaside.fbsbx.com" ||
    Number(info.file_size) > 5242880
  )
    throw new BotError("Media inválida")
  const r = await request(url.href, { headers })
  const mime = r.headers.get("content-type")?.split(";")[0]
  if (!mime || !["image/jpeg", "image/png", "image/webp"].includes(mime))
    throw new BotError("Formato inválido")
  const blob = await r.blob()
  if (!blob.size || blob.size > 5242880) throw new BotError("Tamaño inválido")
  if (listing) {
    // WhatsApp no usa el canvas del formulario. Mantener los límites de media del canal.
    if (mime === "image/jpeg") {
      if (!(await validPhoto(blob, 5242880, 8192))) throw new BotError("Foto inválida")
    } else {
      const bytes = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
      const magic = String.fromCharCode(...bytes)
      if (
        mime === "image/png"
          ? !magic.startsWith("\x89PNG\r\n\x1a\n")
          : !/^RIFF[\s\S]{4}WEBP/.test(magic)
      )
        throw new BotError("Foto inválida")
    }
  }
  const path = "property-photos/bot/" + crypto.randomUUID() + "." + mime.slice(6)
  await backend(env)("/storage/v1/object/" + path, blob, { "content-type": mime })
  return env("SUPABASE_URL") + "/storage/v1/object/public/" + path
}
function publicar(
  phone: string,
  content: NonNullable<ReturnType<typeof contenido>>,
  env: Env,
) {
  return fetch(graph + env("PHONE_NUMBER_ID") + "/messages", {
    method: "POST",
    redirect: "error",
    headers: { ...json, Authorization: "Bearer " + env("WHATSAPP_TOKEN") },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone.slice(1),
      ...content,
    }),
    signal: AbortSignal.timeout(10000),
  })
}

type Turno = DatosPlantilla & {
  id: string
  phone: string
  at: number
  hasta: number
  nombre: PlantillaPrueba
}

export async function enviarPlantilla(env: Env, rpc: Rpc) {
  try {
    if (env("WA_PLANTILLAS") !== "1") return false
  } catch {
    return false
  }
  // El permiso consume el único intento antes de salir a Graph.
  const turno = (await rpc("wa_reservar_plantilla", {})) as Turno | null
  if (!turno) return false
  const { id, phone, at, hasta, nombre } = turno
  const params = parametros(nombre, turno)
  if (!params) {
    await rpc("wa_omitir_plantilla", { intento: id })
    return true
  }
  let externo: string | null = null
  let codigo: number | null = null
  try {
    const now = Date.now()
    if (turnoValido(nombre, at, hasta, now)) {
      const content = contenido(at, now, "", nombre, params)
      if (content?.template) {
        const r = await publicar(phone, content, env)
        const data = await r.json()
        const wamid = data?.messages?.[0]?.id
        if (r.ok && typeof wamid === "string" && wamid) externo = wamid
        else codigo = Number.isSafeInteger(data?.error?.code) ? data.error.code : r.status
      }
    }
  } catch {
    // Un timeout puede ocurrir después de que Meta acepte el mensaje.
  }
  if (!externo) console.error("Plantilla sin confirmar, revisión manual", codigo)
  await rpc("wa_resultado_plantilla", { intento: id, externo, codigo })
  return true
}

export async function enviar(
  j: Pick<Job, "at" | "phone">,
  reply: string,
  env: Env,
  permiso: () => Promise<unknown>,
  intentos = 4,
) {
  for (let attempt = 0; attempt < intentos; attempt++) {
    if (attempt) await wait(500 * 2 ** attempt)
    let allowed = await permiso()
    while (allowed === "esperar") {
      await wait(60)
      allowed = await permiso()
    }
    const content = contenido(j.at, Date.now(), reply)
    if (!allowed || !content) return null
    const r = await publicar(j.phone, content, env)
    if (r.ok) {
      const id = (await r.json()).messages?.[0]?.id
      if (typeof id === "string" && id) return id
    } else {
      await logFailure("Meta", r)
    }
    if (r.status !== 429 && r.status < 500) break
  }
  throw new BotError("No se confirmó el envío")
}
export async function avisarWhatsApp(
  env: Env,
  rpc: Rpc,
  lead: string,
  origen: string,
  motivo: "derivacion" | "espera",
) {
  const numero = numeroFer(env)
  if (!numero) return
  const destino = "+" + numero
  const aprobada =
    opcional(env, "WA_PLANTILLAS") === "1" && opcional(env, "WA_AVISO_FER_APROBADA") === "1"
  const datos = (await rpc("wa_aviso_whatsapp", {
    destino,
    lead,
    origen,
    motivo,
  })) as DatosAviso | null
  if (!datos) return
  const lineas = resumenFer(datos, motivo)
  for (let i = 0; i < 3; i++) {
    if (i) await wait(1000 * 2 ** (i - 1))
    const body = avisoLead(datos.entrada, Date.now(), lineas, aprobada)
    if (!body) return
    // Un timeout puede ocultar una entrega exitosa. Reintentar solo rechazos explícitos.
    const r = await publicar(destino, body, env)
    if (r.ok) return
    if (r.status !== 429 && r.status < 500) break
  }
  throw new BotError("No se confirmó el aviso a Fer")
}

async function notificar(
  env: Env,
  rpc: Rpc,
  lead: string,
  id: string,
  motivo: "alta" | "espera" | "derivacion",
  subject?: string,
  detalle?: string,
) {
  const correo = async () => {
    for (let i = 0; i < 3; i++) {
      try {
        return await avisar(lead, env, id, subject, detalle)
      } catch {
        if (i < 2) await wait(1000 * 2 ** i)
      }
    }
    console.error("No se confirmó el correo a Fer")
  }
  await Promise.all([
    correo(),
    motivo === "alta"
      ? undefined
      : avisarWhatsApp(env, rpc, lead, id, motivo).catch(() =>
          console.error("No se confirmó el WhatsApp a Fer"),
        ),
  ])
}

async function avisar(
  id: string,
  env: Env,
  key: string,
  subject = "Un lead necesita tu atención",
  detalle = "",
) {
  await sendNotice(
    env,
    {
      purpose: "lead",
      id: key,
      to: env("FER_EMAIL"),
      subject,
      text: detalle + "Revisá la conversación en " + env("APP_URL") + "/admin/leads?id=" + id,
    },
    12000,
  )
}
type Aviso = {
  lead: string
  id: string
  motivo: "alta" | "espera"
  nombre: string | null
  zona: string | null
  unidades: number | null
  fotos: number
}
export async function avisarFer(env: Env, rpc: Rpc) {
  const a = (await rpc("wa_aviso_fer", {})) as Aviso | null
  if (!a) return false
  const subject =
    a.motivo === "alta"
      ? "Un alojamiento completó su borrador"
      : "Onboarding sin respuesta hace más de una hora"
  const detalle =
    [
      a.nombre ?? "Sin nombre",
      a.zona ?? "Zona pendiente",
      "Unidades: " + (a.unidades ?? "sin definir"),
      "Fotos: " + a.fotos,
    ].join(" · ") + "\n"
  await notificar(env, rpc, a.lead, a.id, a.motivo, subject, detalle)
  return true
}
function contactoFer(env: Env, seguimiento: boolean) {
  const numero = numeroFer(env)
  if (!numero) return ""
  const local = /^549353(\d{3})(\d{4})$/.exec(numero)
  const telefono = local ? `+54 9 353 ${local[1]}-${local[2]}` : "+" + numero
  return seguimiento
    ? ` Si preferís, escribile directo al ${telefono}.`
    : ` Podés escribirle directo a Fer al ${telefono}.`
}

// Si no se puede leer el link, el alta ya está hecha: se avisa sin él.
async function pagina(env: Env, id: unknown) {
  try {
    const key = env("SUPABASE_SERVICE_ROLE_KEY")
    const res = await request(
      env("SUPABASE_URL") + "/rest/v1/properties?select=slug,status&id=eq." + String(id),
      { headers: { apikey: key, Authorization: "Bearer " + key } },
    )
    const [fila] = (await res.json()) as { slug: string; status: string }[]
    return fila?.status === "active" ? env("APP_URL") + "/" + fila.slug : ""
  } catch (e) {
    console.error("Link publicado:", diagnostic(e))
    return ""
  }
}

export async function procesar(j: Job, env: Env, rpc: Rpc) {
  const accion = (op: string, data: unknown = {}) => rpc("wa_accion", { mid: j.id, op, data })
  // El número se agrega al enviar. No queda en el historial que recibe el modelo.
  async function contacto(seguimiento: boolean, prefix = "") {
    if (!contenido(j.at, Date.now(), "")) return {}
    const base = seguimiento
      ? "Fer ya recibió tu mensaje y te responde a la brevedad."
      : "Te paso con Fer para que te ayude personalmente."
    const texto = prefix === sinRespuesta ? prefix : (prefix ? prefix + " " : "") + base
    const mensaje = texto + contactoFer(env, seguimiento)
    try {
      const wamid = await enviar(j, mensaje, env, () =>
        accion(seguimiento ? "permiso_aviso" : "permiso"),
      )
      return wamid ? { texto, wamid } : {}
    } catch (e) {
      console.error("Contacto de Fer:", diagnostic(e))
      return {}
    }
  }
  let derivando = false
  async function escalar(reply?: string) {
    if (derivando) return
    derivando = true
    const id = await accion("escalar", {
      ...(await contacto(false, reply)),
      revisar: reply === sinRespuesta,
    })
    if (typeof id !== "string") return
    await notificar(env, rpc, id, j.id, "derivacion")
  }
  if (!j.enabled) {
    const desde = Date.parse(j.state.derivacion ?? "")
    if (
      !j.state.aviso &&
      j.at >= Math.floor(desde / 1000) * 1000 &&
      Date.now() < desde + 12 * 3600000 &&
      j.attempt === 1 &&
      !j.limited &&
      !baja(j.text)
    ) {
      const aviso = await contacto(true)
      if (aviso.wamid) {
        await accion("enviado", aviso)
        return
      }
    }
    await accion("fin")
    return
  }
  let cierre = false
  try {
    const active = opcional(env, "WA_AVISOS") === "1"
    const decliningNews =
      active && j.state.gratuito?.askingNews && /^no[.! ]*$/i.test(j.text.trim())
    if (!decliningNews && !sinFotos(j.state, j.text) && baja(j.text)) {
      await accion("baja")
      return
    }
    if (j.limited || j.attempt > 1 || !contenido(j.at, Date.now(), "")) {
      if (j.state.paso === "listo") {
        await accion("fin")
        return
      }
      return await escalar()
    }
    const upload = (id: string) => photo(id, env, true)
    const aviso = offerTurn(j, env) ?? (await listingTurn(j, env, rpc, upload))
    if (aviso) {
      if ("human" in aviso) {
        // Una duda escrita sobre Fechas Libres la contesta Claude; fotos y archivos, una persona.
        if (!j.state.oferta || j.media || j.medias?.length) return await escalar()
        const duda = await redactar(j, "", env, fechasLibres(env("APP_URL")))
        if (!duda) return await escalar()
        const enviado = await enviar(j, duda, env, () => accion("permiso"))
        if (!enviado) return await accion("fin")
        await accion("enviado", { texto: duda, wamid: enviado })
        return
      }
      if (aviso.state && !(await accion("estado", aviso.state))) return
      const wamid = await enviar(j, aviso.reply, env, () => accion("permiso"))
      if (!wamid) return await accion("fin")
      await accion("enviado", { texto: aviso.log ?? aviso.reply, wamid })
      return
    }
    const a = await decidir(
      active && (j.state.oferta ?? j.state.gratuito)
        ? { ...j, state: (j.state.oferta ?? j.state.gratuito)!.previous }
        : j,
      env,
    )
    if (a.op === "fin") {
      await accion("fin")
      return
    }
    if (a.op === "baja") {
      await accion("baja")
      return
    }
    if (a.op === "escalar") return await escalar(a.reply)
    let reply: string
    if (a.op === "alta") {
      const galeria = []
      for (const id of a.fotos) galeria.push(await photo(id, env))
      const p = await accion("alta", {
        acepta: true,
        perfil: { ...a.perfil, galeria, publicar: a.publicar },
      })
      if (!p) return
      const url = env("APP_URL")
      const invite = await backend(env)(
        "/auth/v1/invite?redirect_to=" + encodeURIComponent(url + "/auth/invitacion"),
        JSON.stringify({ email: a.perfil.email }),
      )
      const acceso = invite.ok
        ? "Te mandamos la invitación por mail. Revisá también spam y promociones. "
        : "Ya tenés cuenta. Ingresá con tu correo. "
      const link = a.publicar ? await pagina(env, p) : ""
      reply = link
        ? "¡Listo, ya está publicada! 🎉\n" +
          link +
          "\n\n" +
          acceso +
          "Desde el panel podés cambiar horarios y seña, cargar tu alias para cobrar y marcar las fechas ocupadas.\n" +
          "Ya empezó tu prueba Pro de 15 días."
        : "¡Tu cuenta está lista! " +
          acceso +
          "Ya empezó tu prueba Pro de 15 días. Publicá cuando quieras en https://nosquedamos.com.ar/panel/publicar"
    } else if (a.op === "estado") {
      cierre = a.state.cierre === true
      reply = a.reply
      // El primer mensaje, el resumen de alta y las fotos conservan su texto exacto.
      const charla =
        j.history?.some((m) => m.direccion === "out") &&
        !a.state.resumen &&
        !cierre &&
        !j.media &&
        !j.medias?.length
      if (charla) {
        const texto = await redactar(j, a.reply, env)
        if (!texto) return await escalar()
        reply =
          /\$\s?(?:49|79)\.000/.test(texto) && !texto.includes("34.300")
            ? texto + "\n\n" + beneficio
            : texto
      }
      if (!(await accion("estado", a.state))) return
    } else return
    const wamid = await enviar(j, reply, env, () => accion("permiso"))
    if (!wamid && cierre) {
      await accion("fin")
      return
    }
    if (!wamid) return await escalar()
    await accion("enviado", { texto: reply, wamid })
  } catch (e) {
    console.error("procesar:", diagnostic(e))
    if (cierre) {
      await accion("fin")
      return
    }
    await escalar()
  }
}
type Recordatorio = Pick<Job, "id" | "phone" | "at"> & { paso: string; hasta: number }
export async function recordar(env: Env, rpc: Rpc) {
  const j = (await rpc("wa_recordatorio", {})) as Recordatorio | { manual: true } | null
  if (!j) return false
  if ("manual" in j) return true
  const mensaje =
    j.paso === "fotos"
      ? "¿Pudiste juntar las fotos? Mandámelas por acá cuando quieras. Si preferís seguir sin fotos, escribí LISTO 📸"
      : j.paso === "oferta"
        ? "¿Pudiste cargar tus fechas libres? Si se te complica, respondeme por acá y te ayudamos 🏡"
        : j.paso === "nombre"
          ? "Si querés, te armo una demo con tu alojamiento para que veas cómo funciona, sin costo ni compromiso. La carga la hacemos nosotros: te hago un par de preguntas por acá y listo, en unos 5 minutos. Muy simple 🙌\n\n¿Te la preparo?"
          : j.paso === "localidad"
            ? "Mirá cómo se ven las fechas libres y el precio final: " +
              demo +
              "\nCon la localidad de tu alojamiento seguimos armando el borrador."
            : "¿Te quedó alguna duda sobre la prueba? Mirá este ejemplo: " + demo
  let externo: string | null = null
  try {
    externo = await enviar(
      j,
      mensaje,
      env,
      async () => {
        const now = Date.now()
        // SQL ya validó el calendario. Volver a controlar el cierre al salir a Meta.
        return now >= j.at + 30 * 60000 && now < j.hasta
      },
      1,
    )
  } catch {
    console.error("No se confirmó el recordatorio")
  }
  await rpc("wa_resultado_recordatorio", { intento: j.id, mensaje, externo })
  return true
}
export async function drain(env: Env, rpc: Rpc, ticket = false) {
  if (!ticket) await wait(4100)
  if (ticket)
    await avisarDueno(env, rpc).catch(() => console.error("No se pudo avisar al dueño"))
  const start = Date.now()
  while (Date.now() - start < 45000) {
    const j = (await rpc("wa_lote", {})) as Job | null
    if (!j) {
      if (
        !ticket ||
        (!(await avisarFer(env, rpc)) &&
          !(await recordar(env, rpc)) &&
          !(await enviarPlantilla(env, rpc)))
      )
        return
      await wait(60)
      continue
    }
    await procesar(j, env, rpc)
  }
}
