import { services } from "./directory"
import { phoneKey } from "./guests"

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
export type Notice = {
  slug: string
  profile: Profile
  email: string
  news_at: string | null
  updated_at: string
  status: string
  clicks: number
}
export async function validPhoto(file: File) {
  if (file.type !== "image/jpeg" || file.size > 500000 || file.size < 100) return false
  const data = new DataView(await file.arrayBuffer())
  if (data.getUint16(0) !== 0xffd8 || data.getUint16(file.size - 2) !== 0xffd9) return false
  // El canvas produce JPEG secuencial. Verificar segmentos y dimensiones antes del escaneo.
  let frame = false
  for (let offset = 2; offset + 4 < file.size;) {
    const marker = data.getUint16(offset),
      length = data.getUint16(offset + 2)
    if (marker < 0xff00 || length < 2 || offset + 2 + length >= file.size - 2) return false
    if (marker === 0xffc0 || marker === 0xffc2) {
      if (length < 11) return false
      const height = data.getUint16(offset + 5),
        width = data.getUint16(offset + 7)
      if (!width || !height || Math.max(width, height) > 1440) return false
      frame = true
    }
    if (marker === 0xffda) return frame && length >= 8
    offset += 2 + length
  }
  return false
}
