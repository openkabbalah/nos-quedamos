import type { OfferDetails, PublicOffer } from "@/app/ofertas/types"

export const kinds = ["Cabaña", "Departamento", "Casa", "Habitación", "Hostel"]
export const amenities = ["Pileta", "Parrilla", "Wifi", "Cochera", "Mascotas", "Desayuno"]

// Solo se aceptan datos conocidos y enlaces a Google Maps e Instagram.
export function parseDetails(form: FormData): OfferDetails {
  const text = (key: string, max: number) =>
    String(form.get(key) ?? "")
      .trim()
      .slice(0, max)
  const out: OfferDetails = {}
  const kind = text("kind", 20)
  if (kinds.includes(kind)) out.kind = kind
  const list = amenities.filter((a) => form.getAll("amenity").includes(a))
  if (list.length) out.amenities = list
  const min = Number(text("minNights", 3))
  if (Number.isInteger(min) && min >= 1 && min <= 60) out.minNights = min
  for (const key of ["checkin", "checkout"] as const)
    if (/^\d\d:\d\d$/.test(text(key, 5))) out[key] = text(key, 5)
  if (text("deposit", 60)) out.deposit = text("deposit", 60)
  if (text("cancel", 160)) out.cancel = text("cancel", 160)
  if (text("about", 500)) out.about = text("about", 500)
  const maps = text("maps", 300)
  try {
    const url = new URL(maps)
    const google = ["maps.app.goo.gl", "goo.gl", "maps.google.com", "www.google.com"]
    if (url.protocol === "https:" && google.includes(url.hostname)) out.maps = url.href
  } catch {}
  const user = text("instagram", 200)
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0]
  if (/^[a-zA-Z0-9._]{1,30}$/.test(user)) out.instagram = user
  return out
}

const DAY = 86_400_000
const nightsOf = (o: PublicOffer) => (Date.parse(o.to) - Date.parse(o.from)) / DAY

// Noches del ejemplo de ahorro: el mínimo del alojamiento (o 3), sin pasar la fecha publicada.
export const sampleNights = (o: PublicOffer) =>
  Math.min(o.details?.minNights ?? 3, nightsOf(o))
export const saving = (o: PublicOffer) => (o.normal - o.price) * sampleNights(o)

const month = (date: string) =>
  new Date(date + "T12:00:00Z").toLocaleDateString("es-AR", { month: "long", timeZone: "UTC" })
export function dateRange(o: Pick<PublicOffer, "from" | "to">) {
  const from = Number(o.from.slice(8)),
    to = Number(o.to.slice(8))
  return o.from.slice(0, 7) === o.to.slice(0, 7)
    ? `${from} al ${to} de ${month(o.to)}`
    : `${from} de ${month(o.from)} al ${to} de ${month(o.to)}`
}

// Viernes a domingo de esta semana (o el que está corriendo).
export function weekend(today: string) {
  const day = new Date(today + "T12:00:00Z").getUTCDay()
  const friday = Date.parse(today) + (day === 0 ? -2 : 5 - day) * DAY
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)
  return { from: iso(friday), to: iso(friday + 2 * DAY) }
}

export function matches(o: PublicOffer, when: string, today: string) {
  if (!when) return true
  if (when === "finde") {
    const w = weekend(today)
    return o.from < w.to && o.to > w.from
  }
  // La salida no cuenta como noche.
  const last = new Date(Date.parse(o.to) - DAY).toISOString().slice(0, 7)
  return o.from.slice(0, 7) <= when && last >= when
}

export function pills(offers: PublicOffer[], today: string) {
  const months = new Set<string>()
  for (const o of offers)
    for (let t = Date.parse(o.from); t < Date.parse(o.to); t += DAY) {
      const m = new Date(t).toISOString().slice(0, 7)
      if (m >= today.slice(0, 7)) months.add(m)
    }
  const list = [{ id: "", label: "Todas" }]
  if (offers.some((o) => matches(o, "finde", today)))
    list.push({ id: "finde", label: "Este finde" })
  for (const m of [...months].sort().slice(0, 5)) {
    const name = month(m + "-01")
    list.push({ id: m, label: name[0].toUpperCase() + name.slice(1) })
  }
  return list
}

// Una tarjeta por alojamiento; primero donde más se ahorra.
export function group(offers: PublicOffer[]) {
  const map = new Map<string, PublicOffer[]>()
  for (const o of offers) map.set(o.offer, [...(map.get(o.offer) ?? []), o])
  return [...map.values()]
    .map((dates) => ({
      best: dates.reduce((a, b) => (saving(b) > saving(a) ? b : a)),
      dates,
    }))
    .sort((a, b) => saving(b.best) - saving(a.best))
}
