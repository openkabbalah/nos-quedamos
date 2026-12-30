"use server"
import { headers } from "next/headers"
import { backend, rpc } from "@/lib/booking-server"
import { parseDetails } from "@/lib/offers"
import { whatsappNumber } from "../../lib/phone"
import { validPhoto } from "../../supabase/functions/_shared/listing-photo"
import { listingKey } from "../../supabase/functions/_shared/listing"
import { dateError, maxDates, type OfferDate } from "../../supabase/functions/_shared/offer"
import { reviewMail } from "../../supabase/functions/_shared/review-mail"
import { hash } from "../alojamientos/server"
import type { Offer } from "./types"

const retry = "No se pudo guardar. Volvé a intentar en unos minutos."

function dates(form: FormData) {
  const all = (key: string) => form.getAll(key).map(String)
  const from = all("from"),
    to = all("to"),
    normal = all("normal"),
    price = all("price")
  const list: OfferDate[] = from.map((value, i) => ({
    from: value,
    to: to[i],
    normal: Number(normal[i]),
    price: Number(price[i]),
  }))
  if (!list.length || list.length > maxDates) return { error: "Cargá entre 1 y 5 fechas." }
  const error = list.map(dateError).find(Boolean)
  return error ? { error } : { list }
}

async function limited(whatsapp: string) {
  const ip = (await headers()).get("cf-connecting-ip") ?? "local"
  return !(await rpc<boolean>("free_limit", {
    ip: await hash(ip),
    phone: await hash(whatsapp),
  }))
}

const notify = () =>
  reviewMail(
    (name) => process.env[name],
    "Fechas Libres: se publicó una oferta",
    "Ya está en la web. Si algo no va, dala de baja en https://nosquedamos.com.ar/admin/ofertas",
  )

export async function publish(form: FormData) {
  const text = (key: string) => String(form.get(key) ?? "").trim()
  const name = text("name"),
    town = text("locality"),
    province = text("province"),
    locality = town + ", " + province
  if (!name || name.length > 100 || !town || !province || locality.length > 100)
    return { error: "Completá el nombre, la localidad y la provincia." }
  const whatsapp = whatsappNumber("+54", text("whatsapp"))
  if (!whatsapp) return { error: "Revisá tu WhatsApp: característica y número." }
  const guests = text("guests") ? Number(text("guests")) : null
  if (guests !== null && !(Number.isInteger(guests) && guests >= 1 && guests <= 100))
    return { error: "Revisá la cantidad de personas." }
  if (form.get("consent") !== "on")
    return { error: "Necesitamos tu autorización para publicar la oferta." }
  const terms = text("terms")
  if (terms.length > 200) return { error: "Las condiciones pueden tener hasta 200 letras." }
  const parsed = dates(form)
  if (!parsed.list) return { error: parsed.error }
  const files = form.getAll("photo").filter((f): f is File => f instanceof File && f.size > 0)
  if (!files.length || files.length > 4) return { error: "Subí entre 1 y 4 fotos." }
  for (const file of files)
    if (!(await validPhoto(file))) return { error: "Revisá las fotos." }
  try {
    if (await limited(whatsapp))
      return { error: "Alcanzaste el límite de envíos. Probá en una hora." }
    const bucket = backend().storage.from("property-photos")
    const urls: string[] = []
    for (const file of files) {
      const path = "avisos/" + crypto.randomUUID() + ".jpg"
      const { error } = await bucket.upload(path, file, { contentType: "image/jpeg" })
      if (error) throw Error()
      urls.push(bucket.getPublicUrl(path).data.publicUrl)
    }
    const [photo, ...photos] = urls
    const details = { ...parseDetails(form), ...(photos.length && { photos }) }
    const key = listingKey()
    const record = await rpc<Offer | null>("offer_owner", {
      op: "create",
      digest: await hash(key),
      payload: {
        consent: true,
        name,
        locality,
        whatsapp,
        guests,
        terms,
        photo,
        details,
        channel: "web",
        dates: parsed.list,
      },
    })
    if (record) {
      await notify()
      return { token: key, record }
    }
  } catch {}
  return { error: retry }
}

async function owner(op: string, token: string, payload: object = {}) {
  if (!/^[a-f0-9]{64}$/.test(token)) return null
  return rpc<Offer | null>("offer_owner", { op, digest: await hash(token), payload })
}
export async function read(token: string) {
  return owner("read", token)
}
export async function removeDate(token: string, id: string) {
  return owner("remove", token, { id })
}
export async function addDates(token: string, form: FormData) {
  const parsed = dates(form)
  if (!parsed.list) return { error: parsed.error }
  try {
    const current = await owner("read", token)
    if (!current) return { error: "El enlace ya no está activo." }
    if (await limited(current.whatsapp))
      return { error: "Alcanzaste el límite de envíos. Probá en una hora." }
    const record = await owner("add", token, { dates: parsed.list })
    if (record) {
      await notify()
      return { record }
    }
  } catch {}
  return { error: retry }
}
