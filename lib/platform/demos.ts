import "server-only"
import { backend, rpc } from "@/lib/booking-server"

const bucket = "property-photos"
const limit = 5 * 1024 * 1024
async function photo(source: string, p: string) {
  const url = new URL(source)
  const hosts = process.env.DEMO_PHOTO_HOSTS?.split(",").map((h) => h.trim().toLowerCase())
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !hosts?.includes(url.hostname)
  )
    throw Error("Origen de imagen no autorizado")
  const response = await fetch(url, {
    // Cloudflare Workers no admite "error"; con "manual" un 3xx queda como !ok.
    redirect: "manual",
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  })
  if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit)
    throw Error("Imagen inválida")
  const reader = response.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      throw Error("Imagen demasiado grande")
    }
    chunks.push(new Uint8Array(value))
  }
  const blob = new Blob(chunks)
  const header = new Uint8Array(await blob.slice(0, 12).arrayBuffer())
  const magic = String.fromCharCode(...header)
  const ext =
    header[0] === 255 && header[1] === 216 && header[2] === 255
      ? "jpeg"
      : magic.startsWith("\x89PNG\r\n\x1a\n")
        ? "png"
        : magic.startsWith("RIFF") && magic.endsWith("WEBP")
          ? "webp"
          : null
  if (!ext) throw Error("Formato inválido")
  const storage = backend().storage.from(bucket)
  const path = p + "/" + crypto.randomUUID() + "." + ext
  // Con un Blob, storage toma el tipo del propio archivo e ignora contentType.
  const file = new Blob([blob], { type: "image/" + ext })
  const { error } = await storage.upload(path, file, { contentType: "image/" + ext })
  if (error) throw error
  return storage.getPublicUrl(path).data.publicUrl
}

export async function removePhotos(p: string) {
  const storage = backend().storage.from(bucket)
  for (;;) {
    const { data, error } = await storage.list(p, { limit: 100 })
    if (error) throw error
    if (!data.length) return
    const deleted = await storage.remove(data.map((file) => p + "/" + file.name))
    if (deleted.error) throw deleted.error
  }
}

export async function importDemo(raw: string, token?: string) {
  const payload = token
    ? await rpc<{
        id: string
        logo: string
        logo_url?: string
        storage_id?: string
        gallery: string[]
        types: { photos: string[] }[]
      }>("demo_page", { token })
    : JSON.parse(raw)
  const p = token ? payload.id : crypto.randomUUID()
  if (token) payload.logo_url = payload.logo
  const prefix = backend()
    .storage.from(bucket)
    .getPublicUrl(p + "/").data.publicUrl
  payload.storage_id = p
  const saved = new Map<string, string>()
  async function copy(url: string) {
    if (url.startsWith(prefix)) return url
    if (!saved.has(url)) saved.set(url, await photo(url, p))
    return saved.get(url)
  }
  async function photos(urls: string[] = []) {
    const result = []
    for (const url of urls) result.push(await copy(url))
    return result
  }
  try {
    if (payload.logo_url) payload.logo_url = await copy(payload.logo_url)
    payload.gallery = await photos(payload.gallery)
    for (const type of payload.types) type.photos = await photos(type.photos)
    if (token) await rpc("demo_photos", { p, images: payload })
    else await rpc("import_demo", { payload })
  } catch (error) {
    // Ante una respuesta perdida, conservar los objetos de una transacción confirmada.
    const check = await backend().from("properties").select("id").eq("id", p).maybeSingle()
    if (!check.error && !check.data && saved.size) await removePhotos(p)
    throw error
  }
}
