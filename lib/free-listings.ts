export { listingInput, type Profile } from "../supabase/functions/_shared/listing"
import type { Profile } from "../supabase/functions/_shared/listing"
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
