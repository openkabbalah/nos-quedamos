export async function validPhoto(file: Blob, maxBytes = 500000, maxSide = 1440) {
  if (file.type !== "image/jpeg" || file.size > maxBytes || file.size < 100) return false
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
      if (!width || !height || Math.max(width, height) > maxSide) return false
      frame = true
    }
    if (marker === 0xffda) return frame && length >= 8
    offset += 2 + length
  }
  return false
}
