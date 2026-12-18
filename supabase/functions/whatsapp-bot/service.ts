import { BotError, diagnostic, logFailure } from "./errors.ts"
import { sendNotice } from "../_shared/mail.ts"
import { decidir, type Env, type Job } from "./flow.ts"
import { contenido } from "./templates.ts"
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
async function photo(media: string, env: Env) {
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
  const path = "property-photos/bot/" + crypto.randomUUID() + "." + mime.slice(6)
  await backend(env)("/storage/v1/object/" + path, blob, { "content-type": mime })
  return env("SUPABASE_URL") + "/storage/v1/object/public/" + path
}
export async function enviar(
  j: Job,
  reply: string,
  env: Env,
  permiso: () => Promise<unknown>,
) {
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await wait(500 * 2 ** attempt)
    let allowed = await permiso()
    while (allowed === "esperar") {
      await wait(60)
      allowed = await permiso()
    }
    const content = contenido(j.at, Date.now(), reply)
    if (!allowed || !content) return null
    const r = await fetch(graph + env("PHONE_NUMBER_ID") + "/messages", {
      method: "POST",
      headers: { ...json, Authorization: "Bearer " + env("WHATSAPP_TOKEN") },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: j.phone.slice(1),
        ...content,
      }),
      signal: AbortSignal.timeout(10000),
    })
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
async function avisar(id: string, env: Env, key: string) {
  await sendNotice(
    env,
    {
      purpose: "lead",
      id: key,
      to: env("FER_EMAIL"),
      subject: "Un lead necesita tu atención",
      text: "Revisá la conversación en " + env("APP_URL") + "/admin/leads?id=" + id,
    },
    12000,
  )
}
export async function procesar(j: Job, env: Env, rpc: Rpc) {
  const accion = (op: string, data: unknown = {}) => rpc("wa_accion", { mid: j.id, op, data })
  async function escalar(reply?: string) {
    const wamid = reply ? await enviar(j, reply, env, () => accion("permiso")) : null
    const id = await accion("escalar", wamid ? { texto: reply, wamid } : {})
    if (typeof id !== "string") return
    for (let i = 0; i < 3; i++) {
      try {
        return await avisar(id, env, j.id)
      } catch {
        if (i < 2) await wait(1000 * 2 ** i)
      }
    }
    console.error("Derivación registrada sin entrega de correo")
  }
  try {
    if (!j.enabled) {
      await accion("fin")
      return
    }
    if (j.limited || j.attempt > 1 || !contenido(j.at, Date.now(), "")) return await escalar()
    const a = await decidir(j, env)
    if (a.op === "baja") {
      await accion("baja")
      return
    }
    if (a.op === "escalar") return await escalar(a.reply)
    let reply: string
    if (a.op === "alta") {
      const galeria = []
      for (const id of a.fotos) galeria.push(await photo(id, env))
      const p = await accion("alta", { acepta: true, perfil: { ...a.perfil, galeria } })
      if (!p) return
      const url = env("APP_URL")
      const invite = await backend(env)(
        "/auth/v1/invite?redirect_to=" + encodeURIComponent(url + "/auth/invitacion"),
        JSON.stringify({ email: a.perfil.email }),
      )
      reply =
        (invite.ok
          ? "¡Tu borrador está listo! Aceptá la invitación por correo y revisalo en "
          : "¡Tu borrador está listo! Ingresá con tu correo al panel y revisalo en ") +
        url +
        "/panel/publicar. Solo vos decidís cuándo publicar."
    } else if (a.op === "estado") {
      if (!(await accion("estado", a.state))) return
      reply = a.reply
    } else return
    const wamid = await enviar(j, reply, env, () => accion("permiso"))
    if (!wamid) return await escalar()
    await accion("enviado", { texto: reply, wamid })
  } catch (e) {
    console.error("procesar:", diagnostic(e))
    await escalar()
  }
}
export async function drain(env: Env, rpc: Rpc) {
  const start = Date.now()
  while (Date.now() - start < 45000) {
    const j = (await rpc("wa_siguiente", {})) as Job | null
    if (!j) return
    await procesar(j, env, rpc)
  }
}
