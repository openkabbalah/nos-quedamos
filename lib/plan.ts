import type { Template } from "./booking"
export type Feed = {
  id: string
  unit: string
  source: "airbnb" | "booking" | "otro"
  url: string
  synced: string | null
  error: string | null
  events: number
  conflicts: { start: string; end: string }[]
}
export type PlanData = {
  pro: boolean
  contracted: boolean
  trial: boolean
  until: string | null
  founder: number | null
  founderUntil: string | null
  monthly: string | null
  template: Template
  slug: string
  upgrade: string | null
  mercadoPago: boolean
  units: { id: string; name: string; token: string }[]
  feeds: Feed[]
}
export const sources = {
  airbnb: "Airbnb",
  booking: "Booking",
  otro: "Otro calendario",
} as const
export const prices = {
  base: 4900000,
  pro: 7900000,
  founderBase: 3900000,
  founderPro: 5900000,
} as const
export function icsDate(d: string) {
  return d.replaceAll("-", "")
}
// Calendario iCal mínimo compatible con Airbnb, Booking y Google Calendar.
export function toIcs(
  name: string,
  events: { id: string; start: string; end: string; summary?: string }[],
) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"
  const clean = (s: string) => s.replace(/[\;,\n\r]/g, " ")
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Nos Quedamos//Reservas//ES",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + clean(name),
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      "UID:" + e.id + "@nosquedamos.com.ar",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + icsDate(e.start),
      "DTEND;VALUE=DATE:" + icsDate(e.end),
      "SUMMARY:" + clean(e.summary || "No disponible"),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ].join("\r\n")
}
export type ReviewsData = {
  pro: boolean
  place: string | null
  placeName: string | null
  reviewUrl: string | null
  average: number | null
  items: {
    id: string
    author: string
    rating: number
    body: string | null
    reply: string | null
    stay: string
    created: string
  }[]
}

export function calendarLinkError(value: string) {
  const invalid = "Pegá un enlace válido y completo que empiece con https://."
  if (!/^https:\/\/[^/\s][^\s\\]{7,1989}$/.test(value)) return invalid
  try {
    const url = new URL(value)
    if (url.username || url.password || url.hash) return invalid
    // Booking también exporta enlaces sin extensión. El importador valida el contenido.
    if (/\.(html?|pdf|csv|xlsx?|jpe?g|png|zip|txt)$/i.test(url.pathname))
      return "Ese archivo no es un calendario .ics. Copiá el enlace de exportación iCal."
  } catch {
    return invalid
  }
}

export function shortCalendarLink(value: string) {
  try {
    const url = new URL(value)
    const token =
      url.searchParams.get("s") ||
      url.searchParams.get("t") ||
      url.searchParams.get("token") ||
      url.pathname
        .split("/")
        .pop()
        ?.replace(/\.ics$/i, "") ||
      ""
    const hint = /^[\w-]{12,}$/.test(token) ? token.slice(0, 4) + "…" + token.slice(-4) : "…"
    return url.host + "/" + hint
  } catch {
    return "Enlace protegido"
  }
}
