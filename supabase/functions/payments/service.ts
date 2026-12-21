import { onlineOrder, orderId, orderResult, legacyResult } from "./orders.ts"
import { mailProvider, mailRequest } from "../_shared/mail.ts"
import { emailTemplate, type Summary } from "./email-template.ts"

type Env = (name: string) => string
const api = "https://api.mercadopago.com"
const encoder = new TextEncoder()
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const base64 = (data: Uint8Array) => btoa(String.fromCharCode(...data))

// Solo mensajes controlados. Los errores nativos pueden incluir URLs o fragmentos de JSON.
export class PaymentError extends Error {}

// Mercado Pago puede repetir credenciales dentro de un mensaje o de cause.
async function oauthDetails(res: Response, body: unknown) {
  const secrets = new Set<string>()
  const collect = (key: string, value: unknown) => {
    if (
      /^(client_secret|code|code_verifier|.*token)$/i.test(key) &&
      typeof value === "string" &&
      value
    )
      secrets.add(value)
    return value
  }
  try {
    for (const [key, value] of Object.entries(body ?? {})) collect(key, value)
    const { error, message, status, cause } = JSON.parse(await res.text(), collect)
    const redact = [...secrets].sort((a, b) => b.length - a.length)
    const details = JSON.stringify({ error, message, status, cause }, (key, value) => {
      if (key && !/^(error|message|status|cause|description|[0-9]+)$/.test(key))
        return undefined
      if (typeof value !== "string") return value
      for (const secret of redact)
        value = value
          .replaceAll(secret, "[oculto]")
          .replaceAll(encodeURIComponent(secret), "[oculto]")
      return value
        .replace(
          /\b(?:Bearer\s+|APP_USR-|TEST-|(?:client_secret|code_verifier|code|\w*token)["']?\s*[:=]\s*["']?)[^\s"',&}]+/gi,
          "[oculto]",
        )
        .slice(0, 500)
    })
    return details === "{}" ? "" : " " + details.slice(0, 2000)
  } catch {
    return ""
  }
}

async function request(
  url: string,
  token: string,
  body?: unknown,
  headers: Record<string, string> = {},
  method = body ? "POST" : "GET",
) {
  const path = new URL(url).pathname.replace(/^\/preapproval\/[^/]+$/, "/preapproval/:id")
  let res: Response
  try {
    res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
        ...headers,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    })
  } catch (error) {
    const reason =
      error instanceof DOMException && error.name === "TimeoutError"
        ? "Timeout"
        : "Error de red"
    throw new PaymentError(reason + " " + path)
  }
  const context = "HTTP " + res.status + " " + path
  if (!res.ok) {
    const details = url === api + "/oauth/token" ? await oauthDetails(res, body) : ""
    throw new PaymentError("Proveedor " + context + details)
  }
  try {
    const text = await res.text()
    return text ? JSON.parse(text) : null
  } catch {
    throw new PaymentError("Respuesta inválida " + context)
  }
}

export async function signed(req: Request, id: string, secret: string) {
  function reject(reason: string) {
    console.error("payments webhook", reason)
    return false
  }
  const requestId = req.headers.get("x-request-id")
  if (!requestId) return reject("Falta x-request-id")
  const header = req.headers.get("x-signature")
  if (!header) return reject("Falta x-signature")
  const parts: Record<string, string> = Object.fromEntries(
    header.split(",").map((s) => s.trim().split("=")),
  )
  if (!/^\d+$/.test(parts.ts)) return reject("x-signature inválido (ts)")
  if (!/^[0-9a-f]{64}$/.test(parts.v1)) return reject("x-signature inválido (v1)")
  if (!/^\d+$/.test(id) && !orderId.test(id)) return reject("data.id no numérico")
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  )
  const signature = Uint8Array.from(parts.v1.match(/../g)!, (pair) => parseInt(pair, 16))
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    signature,
    encoder.encode(
      "id:" + id.toLowerCase() + ";request-id:" + requestId + ";ts:" + parts.ts + ";",
    ),
  )
  return valid || reject("HMAC no coincide")
}

type Mail = {
  mail_summary?: Summary | null
  id: string
  sender: string
  event: string
  recipient: string
  reply_to: string | null
  body: string
  attempts: number
  created_at: string
}
function service(env: Env) {
  const url = env("SUPABASE_URL")
  const key = env("SUPABASE_SERVICE_ROLE_KEY")
  const db = (path: string, body?: unknown, method?: string) =>
    request(
      url + "/rest/v1/" + path,
      key,
      body,
      { apikey: key, Prefer: "resolution=merge-duplicates,return=minimal" },
      method,
    )
  const rpc = (name: string, args: unknown = {}) =>
    request(url + "/rest/v1/rpc/" + name, key, args, { apikey: key })
  function sandbox() {
    const mode = env("MP_MODE")
    if (mode !== "sandbox" && mode !== "production")
      throw new PaymentError("Modo de pago inválido")
    return mode === "sandbox"
  }
  async function encryptionKey() {
    const raw = bytes(env("MP_TOKEN_KEY"))
    if (raw.length !== 32) throw new PaymentError("Clave inválida")
    return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"])
  }
  async function exchange(
    property: string,
    grant: Record<string, string>,
    collector?: string,
  ) {
    const data = await request(api + "/oauth/token", "", {
      client_id: env("MP_CLIENT_ID"),
      client_secret: env("MP_CLIENT_SECRET"),
      test_token: sandbox(),
      ...grant,
    })
    if (
      !data.access_token ||
      !data.user_id ||
      !data.expires_in ||
      (collector && collector !== String(data.user_id))
    )
      throw new PaymentError("Cuenta inválida")
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: encoder.encode(property) },
      await encryptionKey(),
      encoder.encode(
        JSON.stringify({
          access: data.access_token,
          refresh: data.refresh_token || grant.refresh_token,
        }),
      ),
    )
    await db("mp_accounts", {
      property_id: property,
      collector: String(data.user_id),
      ciphertext: base64(iv) + "." + base64(new Uint8Array(encrypted)),
      expires_at: new Date(Date.now() + data.expires_in * 1000).toISOString(),
    })
    return data.access_token as string
  }
  async function account(property: string) {
    const [row] = await db("mp_accounts?property_id=eq." + encodeURIComponent(property))
    const [iv, cipher] = row.ciphertext.split(".")
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(iv), additionalData: encoder.encode(property) },
      await encryptionKey(),
      bytes(cipher),
    )
    const tokens = JSON.parse(new TextDecoder().decode(plain))
    const access =
      Date.parse(row.expires_at) > Date.now() + 60000
        ? tokens.access
        : await exchange(
            property,
            { grant_type: "refresh_token", refresh_token: tokens.refresh },
            row.collector,
          )
    return { access, collector: row.collector }
  }
  async function preference(token: string, gift?: Record<string, string>) {
    const c = gift
      ? await rpc("gift_order", gift)
      : await rpc("mp_checkout", { p_token: token })
    const { access } = await account(c.property)
    const amount = Number(c.deposit)
    if (!Number.isSafeInteger(amount) || amount <= 0) throw new PaymentError("Seña inválida")
    const back = env("APP_URL") + "/" + c.slug + (gift ? "/extras" : "")
    const orders = env("MP_API") === "orders"
    const test = sandbox()
    const callback =
      url + "/functions/v1/payments?property=" + c.property + "&source_news=webhooks"
    const title = gift ? "Voucher de regalo" : "Seña de reserva " + c.code
    const body = orders
      ? onlineOrder(c.reference, amount, c.expires, title, callback, back)
      : {
          external_reference: c.reference,
          items: [{ title, quantity: 1, currency_id: "ARS", unit_price: amount / 100 }],
          expires: true,
          expiration_date_from: new Date().toISOString(),
          expiration_date_to: new Date(c.expires).toISOString(),
          notification_url: callback,
          back_urls: { success: back, pending: back, failure: back },
        }
    const result = await request(
      api + (orders ? "/v1/orders" : "/checkout/preferences"),
      access,
      body,
      { "X-Idempotency-Key": c.reference },
    )
    const checkout = orders
      ? result.checkout_url
      : test
        ? result.sandbox_init_point
        : result.init_point
    if (!checkout || new URL(checkout).protocol !== "https:")
      throw new PaymentError("Enlace de pago inválido")
    return gift ? { checkout } : { checkout, reference: c.reference }
  }
  async function webhook(req: Request, params: URLSearchParams) {
    const id = params.get("data.id") || ""
    if (!(await signed(req, id, env("MP_WEBHOOK_SECRET"))))
      return new Response(null, { status: 401 })
    const property = params.get("property")
    if (!property || !/^[-a-f0-9]{36}$/.test(property))
      return new Response(null, { status: 400 })
    const { access, collector } = await account(property)
    // El selector sólo afecta altas. Los dos tipos de notificación sobreviven al rollback.
    const orders = orderId.test(id)
    const resource = await request(
      api + (orders ? "/v1/orders/" : "/v1/payments/") + id,
      access,
    )
    const payment = (orders ? orderResult : legacyResult)(resource, id, collector, !sandbox())
    if (!payment) return new Response(null, { status: 400 })
    const { amount, status } = payment
    const rejected = ["rejected", "cancelled"].includes(status)
    const adjustment = ["charged_back", "refunded", "partially_refunded"].includes(status)
      ? status
      : null
    if (!rejected && !adjustment && status !== "approved")
      return new Response(null, { status: 200 })
    if (rejected) {
      await rpc("mp_rejected", {
        p_property: property,
        p_collector: collector,
        p_reference: payment.reference,
        p_created: payment.created,
      })
      return new Response(null, { status: 200 })
    }
    // La RPC exige un pago acreditado y sólo encola el aviso para revisión.
    await rpc(adjustment ? "mp_adjustment" : "mp_credit", {
      ...(adjustment ? { p_state: adjustment } : {}),
      p_property: property,
      p_collector: collector,
      p_reference: payment.reference,
      p_payment: payment.payment,
      p_amount: amount,
    })
    return new Response(null, { status: 200 })
  }

  // Aviso al celular de quien recibe el mail, si es del equipo y activó notificaciones.
  async function push(mail: Mail) {
    const targets: { id: string; endpoint: string; p256dh: string; auth: string }[] =
      await rpc("push_targets", { email: mail.recipient })
    if (!Array.isArray(targets) || !targets.length) return
    // Import dinámico: solo existe en Deno (los tests de Node no lo cargan).
    const spec = "npm:web-push@3.6.7"
    const webpush = (await import(/* @vite-ignore */ spec)).default
    webpush.setVapidDetails(
      "mailto:hola@nosquedamos.com.ar",
      env("VAPID_PUBLIC_KEY"),
      env("VAPID_PRIVATE_KEY"),
    )
    const text = mail.body.replaceAll("{app}", env("APP_URL")).replace(/\s+/g, " ")
    const payload = JSON.stringify({
      title: mail.event + " · " + mail.sender.slice(0, 60),
      body: text.length > 140 ? text.slice(0, 137) + "…" : text,
      url: "/panel",
      tag: mail.id,
    })
    for (const t of targets) {
      try {
        await webpush.sendNotification(
          { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
          payload,
          { TTL: 86400, urgency: "high" },
        )
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410)
          await db("push_subscriptions?id=eq." + t.id, undefined, "DELETE")
      }
    }
  }

  async function deliver(mail: Mail, provider: "brevo" | "resend") {
    // El aviso push sale una sola vez, aunque el mail se reintente.
    if (mail.attempts <= 1) await push(mail).catch(() => {})
    let result
    try {
      if (mail.attempts > 1) {
        if (provider === "brevo") {
          // Brevo no admite claves de idempotencia. Revalidar antes de reenviar.
          const fields = "&select=status,attempts,sent_at,provider_id"
          const [current] = await db("message_log?id=eq." + mail.id + fields)
          if (
            current?.status !== "sending" ||
            current.attempts !== mail.attempts ||
            current.sent_at ||
            current.provider_id
          )
            return
        } else if (Date.now() - Date.parse(mail.created_at) > 23 * 3600000) {
          throw new PaymentError("Revisar entrega")
        }
      }
      const sender = mail.sender.replace(/[^\p{L}\p{N} .-]/gu, "").slice(0, 80)
      const owner = [
        "Transferencia declarada",
        "Devolución pendiente",
        "Revisar pago de Mercado Pago",
      ].includes(mail.event)
      const subject = mail.event + " · " + sender
      const texto =
        mail.body.replaceAll("{app}", env("APP_URL")) +
        (owner ? "\n" + env("APP_URL") + "/panel" : "")
      const { html, text } = emailTemplate({
        propiedad: mail.sender,
        evento: mail.event,
        ubicacion: mail.mail_summary?.ubicacion,
        resumen: mail.mail_summary,
        texto,
      })
      const { url, headers, body } = mailRequest(provider, env, {
        id: mail.id,
        sender,
        to: mail.recipient,
        subject,
        text,
        html,
        replyTo: mail.reply_to || undefined,
      })
      const response = await request(url, "", body, headers)
      const providerId = provider === "brevo" ? response.messageId : response.id
      if (typeof providerId !== "string" || !providerId)
        throw new PaymentError("Falta identificador")
      result = { status: "sent", sent_at: new Date().toISOString(), provider_id: providerId }
    } catch {
      result = {
        status: mail.attempts >= 5 ? "failed" : "queued",
        retry_at: new Date(Date.now() + 60000 * 2 ** mail.attempts).toISOString(),
      }
    }
    const attempt = "message_log?id=eq." + mail.id + "&attempts=eq." + mail.attempts
    await db(attempt + "&status=eq.sending", result, "PATCH")
  }
  async function maintenance() {
    const jobs = await rpc("demo_jobs", { done: null })
    // Un fallo del proveedor de abonos no debe frenar el borrado de fotos.
    let failed = false
    for (const plan of jobs.plans) {
      try {
        if (plan.subscription && !(plan.amount === 0 && plan.paused)) {
          await request(
            api + "/preapproval/" + encodeURIComponent(plan.subscription),
            env("PLATFORM_MP_TOKEN"),
            plan.amount === 0
              ? { status: "paused" }
              : {
                  ...(plan.paused ? { status: "authorized" } : {}),
                  auto_recurring: {
                    transaction_amount: plan.amount / 100,
                    currency_id: "ARS",
                  },
                },
            {},
            "PUT",
          )
        }
        if ("paused" in plan)
          await rpc("subscription_synced", { org: plan.id, amount: plan.amount })
        else await db("organizations?id=eq." + plan.id, { monthly: plan.amount }, "PATCH")
      } catch {
        failed = true
      }
    }
    const storage = url + "/storage/v1/object/"
    for (const p of jobs.photos) {
      try {
        const files: { name: string }[] = await request(
          storage + "list/property-photos",
          key,
          { prefix: p + "/", limit: 100 },
          { apikey: key },
        )
        if (files.length)
          await request(
            storage + "property-photos",
            key,
            { prefixes: files.map((file) => p + "/" + file.name) },
            { apikey: key },
            "DELETE",
          )
        if (files.length < 100) await rpc("demo_jobs", { done: p })
      } catch {
        failed = true
      }
    }
    if (failed) throw new PaymentError("Hay tareas pendientes de reintento")
  }
  return {
    maintenance,
    webhook,
    exchange,
    preference,
    async mail() {
      const provider = mailProvider(env("EMAIL_PROVIDER"))
      if (!provider) throw new PaymentError("Proveedor de correo inválido")
      const batch: Mail[] = await rpc("claim_mail_for_delivery")
      for (const item of batch) await deliver(item, provider)
    },
  }
}

export async function handle(req: Request, env: Env) {
  if (req.method !== "POST") return new Response(null, { status: 405 })
  let input:
    | { action: "connect"; property: string; code: string; verifier: string }
    | { action: "preference"; token: string; gift?: Record<string, string> }
    | { action: "mail" | "maintenance" }
    | undefined
  try {
    const app = service(env)
    const params = new URL(req.url).searchParams
    if (params.has("data.id")) return await app.webhook(req, params)
    if (req.headers.get("x-internal") !== env("PAYMENTS_INTERNAL"))
      return new Response(null, { status: 401 })
    input = await req.json()
    switch (input?.action) {
      case "connect":
        await app.exchange(input.property, {
          grant_type: "authorization_code",
          code: input.code,
          redirect_uri: env("APP_URL") + "/panel/mp/callback",
          code_verifier: input.verifier,
        })
        break
      case "preference":
        return Response.json(await app.preference(input.token, input.gift))
      case "maintenance":
        await app.maintenance()
        break
      case "mail":
        await app.mail()
        break
      default:
        return new Response(null, { status: 400 })
    }
    return Response.json({ ok: true })
  } catch (cause) {
    const e =
      cause instanceof PaymentError
        ? cause
        : new Error(cause instanceof SyntaxError ? "JSON inválido" : "Error interno")
    console.error("payments", input?.action, (e as Error).message)
    return new Response(null, { status: 503 })
  }
}
