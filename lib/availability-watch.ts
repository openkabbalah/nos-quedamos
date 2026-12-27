import { localDate, nights } from "./dates"
import type { StayRequest } from "./booking"

export const noAvailability = "No hay lugar para esa estadía. Probá otras fechas o cantidades."
export type WatchCount = { check_in: string; check_out: string; waiting: number }
export function watchPayload(r: StayRequest, form: FormData, now = new Date()) {
  const name = String(form.get("name") ?? "").trim(),
    email = String(form.get("email") ?? "")
      .trim()
      .toLowerCase()
  if (
    form.get("website") ||
    form.get("consent") !== "yes" ||
    !name ||
    name.length > 100 ||
    email.length > 254 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
  )
    return null
  const { propertyId, checkIn, checkOut, adults, children, babies, pets } = r
  if (
    !/^[a-f0-9-]{36}$/i.test(propertyId) ||
    checkIn <= localDate(now) ||
    adults < 1 ||
    ![adults, children, babies, pets].every((n) => Number.isInteger(n) && n >= 0 && n <= 100)
  )
    return null
  try {
    if (nights(checkIn, checkOut) > 366) return null
  } catch {
    return null
  }
  return {
    propertyId,
    checkIn,
    checkOut,
    adults,
    children,
    babies,
    pets,
    name,
    email,
    consent: true,
  }
}
export function watchGroup(q: Record<string, string>, maxPets: number) {
  const count = (s: string) => (/^\d{1,3}$/.test(s) ? Math.min(100, Number(s)) : 0)
  return {
    children: count(q.ninos),
    babies: count(q.bebes),
    pets: Math.min(maxPets, count(q.mascotas)),
  }
}
