"use server"
import { headers } from "next/headers"
import { rpc, backend } from "@/lib/booking-server"
import { listingInput, validPhoto, type Notice } from "@/lib/free-listings"
import { enabled, hash } from "./server"

async function owner(op: string, token: string, payload: object = {}) {
  if (!enabled || !/^([a-f0-9]{64})$/.test(token)) return null
  return rpc<Notice | null>("free_owner", { op, digest: await hash(token), payload })
}
export async function manage(token: string, remove = false) {
  return owner(remove ? "remove" : "read", token)
}
export async function submitNotice(form: FormData, token: string) {
  if (!enabled) return { error: "Los avisos están en pausa." }
  let fields
  try {
    fields = listingInput(form)
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Revisá los datos." }
  }
  try {
    const files = form.getAll("photo")
    if (files.length > 10) return { error: "Podés subir hasta 10 fotos." }
    const current = token ? await owner("read", token) : null
    if (token && (!current || current.status === "baja"))
      return { error: "El enlace ya no está activo." }
    const photos = current?.profile.photos.filter((_, i) => form.has("keep" + i)) ?? []
    if (photos.length + files.length > 10) return { error: "Podés subir hasta 10 fotos." }
    const ip = (await headers()).get("cf-connecting-ip") ?? "local"
    if (
      !(await rpc<boolean>("free_limit", {
        ip: await hash(ip),
        phone: await hash(fields.profile.whatsapp),
      }))
    )
      return { error: "Alcanzaste el límite de envíos. Probá en una hora." }
    for (const file of files)
      if (!(file instanceof File) || !(await validPhoto(file)))
        return { error: "Revisá las fotos. Solo JPEG comprimidos de hasta 500 KB." }
    const bucket = backend().storage.from("property-photos")
    for (const file of files) {
      const path = "avisos/" + crypto.randomUUID() + ".jpg"
      const { error } = await bucket.upload(path, file, { contentType: "image/jpeg" })
      if (error) throw Error()
      photos.push(bucket.getPublicUrl(path).data.publicUrl)
    }
    const slug =
      fields.profile.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 55) +
      "-" +
      crypto.randomUUID().slice(0, 12)
    const key =
      token ||
      crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "")
    const record = await owner(token ? "edit" : "create", key, {
      ...fields,
      slug,
      profile: { ...fields.profile, photos },
    })
    if (record) return { token: key, record }
  } catch {}
  return { error: "No se pudo guardar. Volvé a intentar en unos minutos." }
}
