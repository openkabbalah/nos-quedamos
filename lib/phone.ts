import { phoneKey } from "../supabase/functions/_shared/phone"

// WhatsApp tal como se guarda: internacional y, si es argentino, +54 9 + 10 dígitos.
// Acepta que lo escriban con 0, con 15, sin el 9 o repitiendo el +54.
export function whatsappNumber(prefix: string, typed: string) {
  const code = prefix.replace(/\D/g, "")
  const digits = typed.replace(/\D/g, "")
  const full =
    typed.trim().startsWith("+") ||
    (code === "54" && digits.startsWith("54") && digits.length >= 12)
  const key = phoneKey("+" + (full ? "" : code) + digits)
  // Las características argentinas son 11, 2xx o 3xx.
  const valid = key.startsWith("54") ? /^549(?=11|[23])\d{10}$/ : /^\d{7,15}$/
  return valid.test(key) ? "+" + key : null
}
