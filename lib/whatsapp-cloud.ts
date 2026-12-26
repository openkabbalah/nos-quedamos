// Cliente mínimo de WhatsApp Cloud API para la app omnicanal (la del bot usa otras claves).
const graph = "https://graph.facebook.com/v25.0/"

export type WaConfig = { token: string; phoneId: string; wabaId: string }
export type Template = { name: string; status: string; category: string; language: string }

export function waConfig(env: Record<string, string | undefined>): WaConfig | null {
  const token = env.WA_OMNI_TOKEN?.trim()
  const phoneId = env.WA_OMNI_PHONE_ID?.trim()
  const wabaId = env.WA_OMNI_WABA_ID?.trim()
  return token && phoneId && wabaId ? { token, phoneId, wabaId } : null
}

export function recipient(input: string) {
  const digits = input.replace(/\D/g, "")
  if (digits.length < 8 || digits.length > 15)
    throw Error("Escribí el número con código de país.")
  return digits
}

export function messagePayload(to: string, text: string) {
  const base = { messaging_product: "whatsapp", to: recipient(to) }
  const body = text.trim()
  // Sin texto se manda la plantilla de prueba de Meta, que no exige conversación abierta.
  return body
    ? { ...base, type: "text", text: { body } }
    : {
        ...base,
        type: "template",
        template: { name: "hello_world", language: { code: "en_US" } },
      }
}

export function templatePayload(name: string, language: string, text: string) {
  if (!/^[a-z0-9_]{1,512}$/.test(name))
    throw Error("El nombre solo admite minúsculas, números y guion bajo.")
  if (!["es_AR", "es", "en_US"].includes(language)) throw Error("Idioma no admitido.")
  const body = text.trim()
  if (!body || body.length > 1024)
    throw Error("El texto tiene que tener entre 1 y 1024 caracteres.")
  if (body.includes("{{")) throw Error("Esta pantalla no admite variables.")
  return { name, language, category: "UTILITY", components: [{ type: "BODY", text: body }] }
}

async function call(config: WaConfig, path: string, body?: object) {
  const response = await fetch(graph + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + config.token,
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  })
  const data = await response.json().catch(() => null)
  // Solo se muestra el mensaje de Meta, nunca la solicitud (lleva la clave).
  if (!response.ok) throw Error(data?.error?.message ?? "Meta respondió " + response.status)
  return data
}

export const sendMessage = (config: WaConfig, to: string, text: string) =>
  call(config, config.phoneId + "/messages", messagePayload(to, text))

export const createTemplate = (
  config: WaConfig,
  name: string,
  language: string,
  text: string,
) => call(config, config.wabaId + "/message_templates", templatePayload(name, language, text))

export async function listTemplates(config: WaConfig): Promise<Template[]> {
  const data = await call(
    config,
    config.wabaId + "/message_templates?fields=name,status,category,language&limit=50",
  )
  return data.data ?? []
}
