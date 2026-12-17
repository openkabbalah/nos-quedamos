import type { Guest } from "./reports"
export type Contact = Omit<Guest, "guest">
export const fields = ["name", "phone", "email", "dni", "notes", "preferences"] as const
export type Field = (typeof fields)[number]
export const labels: Record<Field, string> = {
  name: "Nombre",
  phone: "WhatsApp",
  email: "Email",
  dni: "DNI",
  notes: "Notas",
  preferences: "Preferencias",
}

export function phoneKey(value: string) {
  const raw = value.trim()
  let n = raw.replace(/\D/g, "").replace(/^00/, "")
  if (/^(\+|00)/.test(raw) && !n.startsWith("54")) return n
  if (n.startsWith("54") && n.length >= 12) n = n.slice(2)
  n = n.replace(/^0/, "").replace(/^9(?=\d{10}$)/, "")
  if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d+)$/, "$1$2")
  return n.length === 10 ? "549" + n : raw.replace(/\D/g, "")
}
export function normalizeGuest(input: unknown): Contact {
  if (!input || typeof input !== "object") throw Error("Fila inválida.")
  if (["guest", "guest_id", "id", "property_id"].some((key) => key in input))
    throw Error("La fila contiene una referencia externa.")
  function get(key: Field, max: number) {
    const v = (input as Record<string, unknown>)[key] ?? ""
    if (typeof v !== "string" || v.trim().length > max || v.includes("\0"))
      throw Error(labels[key] + " inválido o demasiado largo.")
    return v.trim()
  }
  const name = get("name", 100),
    email = get("email", 254).toLowerCase(),
    raw = get("phone", 40),
    phone = phoneKey(raw),
    dni = get("dni", 20).replace(/[.\s-]/g, "")
  if (!name) throw Error("Falta el nombre.")
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Error("Email inválido.")
  if (
    raw &&
    (!/^\+?[\d\s().-]+$/.test(raw) ||
      !/^\d{8,15}$/.test(phone) ||
      (phone.startsWith("54") && !/^549\d{10}$/.test(phone)))
  )
    throw Error("WhatsApp inválido. Incluí el código de área.")
  if (dni && !/^\d{7,8}$/.test(dni)) throw Error("El DNI debe tener 7 u 8 dígitos.")
  return {
    name,
    email: email || null,
    phone: phone || null,
    dni: dni || null,
    notes: get("notes", 2000) || null,
    preferences: get("preferences", 2000) || null,
  }
}
export function guestMatches(g: Guest, q: string) {
  const needle = q.toLowerCase().trim()
  const digits = q.replace(/\D/g, "")
  return (
    [g.name, g.email, g.phone, g.dni].some((v) => v?.toLowerCase().includes(needle)) ||
    Boolean(
      digits &&
      !/[a-z]/i.test(q) &&
      ([g.dni, g.phone].some((v) => v?.replace(/\D/g, "").includes(digits)) ||
        (g.phone && phoneKey(g.phone) === phoneKey(q))),
    )
  )
}
