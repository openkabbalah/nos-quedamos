export const maxVideoBytes = 50 * 1024 * 1024
export const videoError = "Elegí un video MP4 de hasta 50 MB."
export function validVideo(type: string, size: number) {
  return (
    type === "video/mp4" && Number.isSafeInteger(size) && size >= 12 && size <= maxVideoBytes
  )
}

// El tipo declarado por el navegador no alcanza. Exigimos una marca de archivo MP4.
export function mp4Header(bytes: Uint8Array) {
  const tag = String.fromCharCode(...bytes.subarray(4, 12))
  return /^ftyp(isom|iso[2-9]|mp4[12]|avc1|M4V |dash|MSNV)$/.test(tag)
}

function pair(text: string) {
  const match = text.trim().match(/^([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)$/)
  if (!match) return null
  const lat = Number(match[1]),
    lng = Number(match[2])
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}
export function coordinates(input: string) {
  if (!URL.canParse(input)) return pair(input)
  const url = new URL(input)
  if (
    !/^https?:$/.test(url.protocol) ||
    !/^(?:(?:www|maps)\.)?google\.(?:com|com\.ar|[a-z]{2})$/.test(url.hostname)
  )
    return null
  for (const key of ["destination", "query", "q", "ll"]) {
    const value = url.searchParams.get(key)
    if (value && pair(value)) return pair(value)
  }
  // El pin identifica el lugar. @ suele ser solo el centro de la cámara.
  let path: string
  try {
    path = decodeURIComponent(url.pathname)
  } catch {
    return null
  }
  const pin = path.match(/!3d([-\d.]+)!4d([-\d.]+)/)
  if (pin) return pair(pin[1] + "," + pin[2])
  const point = path.match(/(?:@|\/)([-\d.]+,\s*[-\d.]+)/)
  return point ? pair(point[1]) : null
}
