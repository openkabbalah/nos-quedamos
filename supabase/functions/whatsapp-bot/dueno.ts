// Avisos al dueño de la plataforma: notificación al celular y correo.
import { sendNotice } from "../_shared/mail.ts"
import { opcional } from "./fer.ts"
import type { Env } from "./flow.ts"
import type { Rpc } from "./webhook.ts"

type Aviso = {
  id: string
  title: string
  body: string
  path: string
  attempts: number
  email: string | null
  mail?: boolean
}
type Device = { endpoint: string; p256dh: string; auth: string }

type WebPush = {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void
  sendNotification: (sub: unknown, payload: string, options: unknown) => Promise<unknown>
}
// La librería la entrega index.ts: el import tiene que ser fijo para que se publique con la función.
let webpush: WebPush | undefined
export const usarWebPush = (lib: WebPush) => {
  webpush = lib
}

// Sin claves ni direcciones de dispositivos en los registros.
const motivo = (e: unknown) =>
  String((e as { body?: string; message?: string })?.body || (e as Error)?.message || e)
    .replace(/https:\/\/\S+/g, "…")
    .slice(0, 200)

async function push(env: Env, rpc: Rpc, email: string, a: Aviso) {
  const devices = (await rpc("push_targets", { email })) as Device[] | null
  if (!devices?.length) return
  const lib = webpush
  if (!lib) throw Error("Sin librería de notificaciones")
  lib.setVapidDetails(
    "mailto:hola@nosquedamos.com.ar",
    env("VAPID_PUBLIC_KEY"),
    env("VAPID_PRIVATE_KEY"),
  )
  const payload = JSON.stringify({ title: a.title, body: a.body, url: a.path, tag: a.id })
  const envios = await Promise.allSettled(
    devices.map((d) =>
      lib.sendNotification(
        { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
        payload,
        { TTL: 86400, urgency: "high" },
      ),
    ),
  )
  for (const e of envios)
    if (e.status === "rejected")
      console.error("push al dueño: rechazado", e.reason?.statusCode, motivo(e.reason))
}

export async function avisarDueno(env: Env, rpc: Rpc) {
  const avisos = await rpc("fer_avisos_tomar", {})
  if (!Array.isArray(avisos)) return
  for (const a of avisos as Aviso[]) {
    const email = a.email || opcional(env, "FER_EMAIL")
    if (!email) continue
    // El push sale una sola vez, aunque el correo se reintente.
    if (a.attempts <= 1)
      await push(env, rpc, email, a).catch((e) =>
        console.error("push al dueño: falló", motivo(e)),
      )
    // Las notificaciones de los clientes ya tienen su correo aparte.
    if (a.mail === false) {
      await rpc("fer_aviso_listo", { aviso: a.id })
      continue
    }
    try {
      await sendNotice(
        env,
        {
          purpose: "aviso",
          id: a.id,
          to: email,
          subject: a.title + " · Nos Quedamos",
          text: a.body + "\n\n" + env("APP_URL") + a.path,
        },
        8000,
      )
      await rpc("fer_aviso_listo", { aviso: a.id })
    } catch {
      console.error("correo al dueño: falló")
    }
  }
}
