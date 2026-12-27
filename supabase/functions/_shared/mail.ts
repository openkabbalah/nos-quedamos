// Sólo APIs web. Se usa en el Worker y en las funciones de Supabase.
type Env = (name: string) => string | undefined
export function mailProvider(value?: string) {
  const provider = value?.trim() || "brevo"
  if (provider === "brevo" || provider === "resend") return provider
  return null
}

type Notice = {
  id: string
  purpose: "baja" | "lead" | "aviso"
  to: string
  subject: string
  text: string
}

export function mailRequest(
  provider: "brevo" | "resend",
  env: Env,
  mail: Omit<Notice, "purpose"> & {
    purpose?: Notice["purpose"]
    sender?: string
    html?: string
    replyTo?: string
  },
) {
  const prefix = provider === "brevo" ? "BREVO" : "RESEND"
  const key = env(prefix + "_API_KEY")?.trim()
  const from = env(prefix + "_FROM")?.trim()
  if (!key || !from || !mail.to) throw Error("Configuración de correo incompleta")
  const { id, subject, text, html, sender, to, replyTo, purpose } = mail
  const headers: Record<string, string> = {}
  if (provider === "brevo") {
    headers["api-key"] = key
    return {
      url: "https://api.brevo.com/v3/smtp/email",
      headers,
      body: {
        sender: { name: sender ?? "Nos Quedamos", email: from },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
        replyTo: replyTo ? { email: replyTo } : undefined,
        // UUID estable de la solicitud o del mensaje que originó la derivación.
        headers: purpose ? { idempotencyKey: id } : undefined,
      },
    }
  }
  headers.Authorization = "Bearer " + key
  headers["Idempotency-Key"] = purpose ? purpose + "-" + id : id
  return {
    url: "https://api.resend.com/emails",
    headers,
    body: {
      from: sender ? sender + " <" + from + ">" : from,
      to: [to],
      subject,
      text,
      html,
      reply_to: replyTo,
    },
  }
}

export async function sendNotice(env: Env, notice: Notice, timeout: number) {
  const provider = mailProvider(env("EMAIL_PROVIDER"))
  if (!provider) throw Error("Proveedor de correo inválido")
  const { url, headers, body } = mailRequest(provider, env, notice)
  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw Error("No se confirmó el envío")
}
