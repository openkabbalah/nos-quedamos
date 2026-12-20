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

// Nunca entregar un prefijo: podría parecer un calendario vacío legítimo.
export async function readCalendar(response: Response) {
  if (response.status !== 200 || !response.body) return null
  const reader = response.body
    .pipeThrough(new TextDecoderStream("utf-8", { fatal: true }))
    .getReader()
  let text = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) return text
    if (text.length + value.length > 2_000_000) {
      await reader.cancel()
      return null
    }
    text += value
  }
}
