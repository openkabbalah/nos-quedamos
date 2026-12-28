"use server"
import { listingSlug, listingKey } from "../../supabase/functions/_shared/listing"
import { reviewMail } from "../../supabase/functions/_shared/review-mail"
import { cookies, headers } from "next/headers"
import { rpc, backend } from "@/lib/booking-server"
import { listingInput, validPhoto, type Notice } from "@/lib/free-listings"
import { enabled, hash } from "./server"

async function owner(op: string, token: string, payload: object = {}) {
  if (!enabled || !/^([a-f0-9]{64})$/.test(token)) return null
  return rpc<Notice | null>("free_owner", { op, digest: await hash(token), payload })
}
export async function manage(token: string, remove = false) {
  const record = await owner(remove ? "remove" : "read", token)
  if (record || remove || !enabled || !/^[a-f0-9]{64}$/.test(token)) return record
  return rpc<{ status: "borrador"; profile: Notice["profile"] } | null>("wa_aviso_previo", {
    digest: await hash(token),
  })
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
    const slug = listingSlug(fields.profile.name)
    const key = token || listingKey()
    const record = await owner(token ? "edit" : "create", key, {
      ...fields,
      slug,
      profile: { ...fields.profile, photos },
      // La base valida el código y respeta la primera recomendación.
      ref: (await cookies()).get("nq_ref")?.value,
    })
    if (record) {
      await reviewMail((name) => process.env[name])
      return { token: key, record }
    }
  } catch {}
  return { error: "No se pudo guardar. Volvé a intentar en unos minutos." }
}
