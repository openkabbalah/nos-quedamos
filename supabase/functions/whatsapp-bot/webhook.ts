import { numeroFer, opcional } from "./fer.ts"
import { z } from "zod"
import { baja, type Env } from "./flow.ts"
export async function firmado(bytes: ArrayBuffer, header: string | null, secret: string) {
  if (!secret || !header || !/^sha256=[0-9a-f]{64}$/i.test(header)) return false
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  )
  return crypto.subtle.verify(
    "HMAC",
    key,
    Uint8Array.from(header.slice(7).match(/../g)!, (x) => parseInt(x, 16)),
    bytes,
  )
}
const message = z.object({
  id: z.string().min(1),
  timestamp: z.coerce.number().int().positive(),
  from: z.string().optional(),
  to: z.string().optional(),
  text: z.object({ body: z.string() }).optional(),
  location: z.unknown().optional(),
  image: z
    .object({ id: z.string().regex(/^\d+$/), caption: z.string().optional() })
    .optional(),
  button: z.object({ text: z.string() }).optional(),
  referral: z.unknown().optional(),
})
const payload = z.object({
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({ field: z.string(), value: z.record(z.string(), z.unknown()) }),
      ),
    }),
  ),
})
const object = z.record(z.string(), z.unknown())
const list = (a: unknown) => z.array(object).catch([]).parse(a)
const digits = (x: unknown) => (typeof x === "string" ? x.replace(/\D/g, "") : "")
export function eventos(input: unknown, phoneId: string, avisos = false) {
  const items = []
  for (const entry of payload.parse(input).entry)
    for (const { field, value: v } of entry.changes) {
      const meta = object.safeParse(v.metadata).data
      if (
        !phoneId ||
        meta?.phone_number_id !== phoneId ||
        !["messages", "history", "smb_message_echoes", "smb_app_state_sync"].includes(field)
      )
        continue
      const history = field === "history" || field === "smb_app_state_sync"
      const echo = field === "smb_message_echoes"
      const self = digits(meta.display_phone_number)
      const groups = [
        v,
        ...list(v.history),
        ...list(v.state_sync),
        ...list(v.smb_app_state_sync),
      ]
      for (const g of groups)
        for (const t of [g, ...list(g.threads)]) {
          const messages = echo
            ? (t.message_echoes ?? t.smb_message_echoes ?? t.messages)
            : t.messages
          for (const candidate of list(messages)) {
            const m = message.safeParse(candidate).data
            if (!m) continue
            const out = echo || history || !!(self && digits(m.from) === self)
            const peer = out ? digits(m.to) || digits(t.id) || digits(m.from) : digits(m.from)
            if (!/^[1-9]\d{7,14}$/.test(peer) || peer === self) continue
            const pin =
              avisos && !out
                ? z
                    .object({
                      latitude: z.number().min(-90).max(90),
                      longitude: z.number().min(-180).max(180),
                    })
                    .safeParse(m.location).data
                : undefined
            const text =
              m.text?.body ??
              m.button?.text ??
              m.image?.caption ??
              (m.image
                ? "[foto]"
                : pin
                  ? "[pin " + pin.latitude.toFixed(6) + "," + pin.longitude.toFixed(6) + "]"
                  : "[sin texto]")
            items.push({
              id: m.id,
              at: m.timestamp,
              author: out ? "fer" : "lead",
              phone: "+" + peer,
              text: text.slice(0, 4096),
              media: m.image?.id,
              history,
              stop: !out && baja(text),
              ad: !!m.referral,
            })
          }
        }
    }
  return items
}
export type Rpc = (name: string, args: Record<string, unknown>) => Promise<unknown>
export async function handle(req: Request, env: Env, rpc: Rpc, start: () => void) {
  const q = new URL(req.url).searchParams
  if (req.method === "GET") {
    const token = env("WHATSAPP_VERIFY_TOKEN")
    return token && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === token
      ? new Response(q.get("hub.challenge"))
      : new Response(null, { status: 403 })
  }
  if (req.method !== "POST") return new Response(null, { status: 405 })
  const ticket = req.headers.get("x-ticket")
  if (ticket && /^[\da-f-]{36}$/.test(ticket) && (await rpc("wa_ticket", { valor: ticket }))) {
    start()
    return new Response("OK")
  }
  const bytes = await req.arrayBuffer()
  if (!(await firmado(bytes, req.headers.get("x-hub-signature-256"), env("META_APP_SECRET"))))
    return new Response(null, { status: 401 })
  const lote = eventos(
    JSON.parse(new TextDecoder().decode(bytes)),
    env("PHONE_NUMBER_ID"),
    opcional(env, "WA_AVISOS") === "1",
  )
  const fer = "+" + numeroFer(env)
  // Los ecos e historiales privados tampoco deben entrar al contexto del modelo.
  const entradas = lote.filter((m) => m.phone === fer && !m.history && m.author === "lead")
  if (entradas.length)
    await rpc("wa_entrada_fer", {
      numero: fer,
      segundos: Math.max(...entradas.map((m) => m.at)),
    })
  const items = lote.filter((m) => m.phone !== fer)
  if (items.length) {
    await rpc(
      opcional(env, "WA_AVISOS") === "1" &&
        items.some((m) => m.stop && /^no[.! ]*$/i.test(m.text.trim()))
        ? "wa_ingreso_avisos"
        : "wa_ingreso",
      { items },
    )
    start()
  }
  return new Response("OK")
}
