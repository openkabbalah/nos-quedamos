// Los errores nativos, de Zod y de los proveedores pueden repetir el mensaje,
// la URL firmada o credenciales. Sólo estos diagnósticos se pueden registrar.
export class BotError extends Error {}

export function diagnostic(error: unknown) {
  if (error instanceof BotError) return error.message
  if (error instanceof DOMException && error.name === "TimeoutError") return "Tiempo agotado"
  if (error instanceof SyntaxError) return "JSON inválido"
  if (error instanceof TypeError) return "Error de red o formato"
  return "Error interno del bot"
}

// Conservamos las partes técnicas del cuerpo. Nunca registramos texto libre,
// identificadores de trazas ni los detalles de destinatarios de Meta.
const types = new Set([
  "invalid_request_error",
  "authentication_error",
  "permission_error",
  "not_found_error",
  "request_too_large",
  "rate_limit_error",
  "api_error",
  "overloaded_error",
  "OAuthException",
  "GraphMethodException",
])
const reasons = [
  'tool_choice: type "tool" and "any" are not supported for this model.',
  "invalid x-api-key",
  "Invalid OAuth access token",
  "Error validating access token",
  "Invalid parameter",
  "Unsupported post request",
  "Recipient phone number not in allowed list",
  "Rate limit exceeded",
  "Overloaded",
  "Internal server error",
]

export async function logFailure(provider: "Anthropic" | "Meta", response: Response) {
  const raw = await response.text().catch(() => "")
  let error
  try {
    const body = JSON.parse(raw)
    error = body?.error ?? body
  } catch {
    error = { message: raw }
  }
  const message = typeof error === "string" ? error : error?.message
  const reason = typeof message === "string" && reasons.find((r) => message.startsWith(r))
  const preview = JSON.stringify({
    type: types.has(error?.type) ? error.type : undefined,
    code:
      Number.isInteger(error?.code) && error.code >= 0 && error.code <= 999999
        ? error.code
        : undefined,
    message: reason || "[omitido]",
  }).slice(0, 300)
  console.error(provider, response.status, preview)
}
