import { phoneKey } from "./phone.ts"
export function mapsLink(raw: string) {
  if (!raw) return ""
  const error = new Error("Pegá un enlace válido de Google Maps.")
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw error
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port) throw error
  const h = url.hostname,
    path = url.pathname
  if (
    (h === "maps.app.goo.gl" && /^\/[a-zA-Z0-9_-]+\/?$/.test(path)) ||
    (h === "goo.gl" && /^\/maps\/[a-zA-Z0-9_-]+$/.test(path)) ||
    (/^(www\.)?google\.com(\.ar)?$/.test(h) && /^\/maps(\/|$)/.test(path)) ||
    (/^maps\.google\.com(\.ar)?$/.test(h) &&
      ((/^(\/maps)?\/?$/.test(path) && url.searchParams.has("q")) ||
        path.startsWith("/maps/")))
  )
    return url.href
  throw error
}
export function listingKey() {
  return crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "")
}
export function listingSlug(name: string) {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 55) +
    "-" +
    crypto.randomUUID().slice(0, 12)
  )
}
export const services = {
  pileta: "Pileta",
  wifi: "Wi-Fi",
  aire: "Aire acondicionado",
  parrilla: "Parrilla",
  cochera: "Estacionamiento",
}

export function listingInput(form: FormData) {
  function field(key: string, max = 100, optional = false) {
    const value = String(form.get(key) ?? "").trim()
    if ((!optional && !value) || value.length > max)
      throw Error("Revisá los campos obligatorios y su extensión.")
    return value
  }
  if (form.get("website") || !form.has("contact"))
    throw Error("Confirmá el permiso para publicar tu contacto.")
  const email = field("email", 254).toLowerCase(),
    phone = field("whatsapp", 30)
  const whatsapp = phoneKey(phone)
  if (
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ||
    !/^\+?[0-9 ()-]+$/.test(phone) ||
    !/^\d{10,15}$/.test(whatsapp) ||
    whatsapp.startsWith("0")
  )
    throw Error("Revisá el correo y el WhatsApp con código de país.")
  const capacity = Number(field("capacity")),
    price = field("price", 12, true).replace(",", ".")
  if (
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > 100 ||
    (price && !/^[0-9]{1,9}(\.\d{1,2})?$/.test(price))
  )
    throw Error("Revisá la capacidad y la tarifa.")
  const [whole, part = ""] = price.split(".")
  const cents = price ? String(BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"))) : null
  if (cents === "0") throw Error("Ingresá un precio positivo o dejalo vacío.")
  const lat = field("lat", 15, true),
    lng = field("lng", 15, true)
  if (!!lat !== !!lng || !(Math.abs(Number(lat)) <= 90 && Math.abs(Number(lng)) <= 180))
    throw Error("Revisá las dos coordenadas.")
  function hour(key: string) {
    const value = field(key)
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw Error("Revisá los horarios.")
    return value
  }
  return {
    email,
    news: form.has("news"),
    profile: {
      name: field("name"),
      locality: field("locality"),
      province: field("province"),
      capacity,
      price: cents,
      map: mapsLink(field("map", 2048, true)),
      lat,
      lng,
      whatsapp,
      arrival: hour("arrival"),
      departure: hour("departure"),
      description: field("description", 1200),
      pets: form.has("pets"),
      amenities: Object.keys(services).filter((k) => form.has(k)) as (keyof typeof services)[],
    },
  }
}
export type Profile = ReturnType<typeof listingInput>["profile"] & { photos: string[] }
