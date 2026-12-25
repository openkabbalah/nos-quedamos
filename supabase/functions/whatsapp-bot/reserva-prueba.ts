// Reserva de prueba: una simulación para que el dueño vea cómo le llegaría. No guarda reservas.
const pedido =
  /\breserva de prueba\b(?:[\s.,:]*(?:con|para|mi alojamiento es)\b)?[\s.,:]*(.*)/i

export function limpiarNombre(texto: string) {
  return texto
    .replace(/[^\p{L}\p{M}\p{N} '’&-]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim()
}

/** null si el mensaje no pide la prueba; "" si la pide sin nombre. */
export function nombreDePrueba(texto: string) {
  const m = pedido.exec(texto)
  return m ? limpiarNombre(m[1]) : null
}

// Próximo viernes y domingo en Argentina.
function finde(ahora: number) {
  const hoy = new Date(ahora - 3 * 3600_000)
  const faltan = (5 - hoy.getUTCDay() + 7) % 7 || 7
  const dia = (n: number) => {
    const d = new Date(hoy.getTime() + n * 86400_000)
    return d.getUTCDate() + "/" + (d.getUTCMonth() + 1)
  }
  return { desde: dia(faltan), hasta: dia(faltan + 2) }
}

export function mensajeDePrueba(nombre: string, ahora = Date.now()) {
  const { desde, hasta } = finde(ahora)
  return (
    "Así te llegaría 👇\n\n🔔 Nueva reserva (de prueba)\n" +
    (nombre || "Tu alojamiento") +
    "\nDel vie " +
    desde +
    " al dom " +
    hasta +
    " · 2 noches · 2 personas\nTotal $ 180.000 · Seña $ 54.000\n\n" +
    "Mirá cómo lo vería tu huésped: https://nosquedamos.com.ar/prueba" +
    (nombre ? "?nombre=" + encodeURIComponent(nombre) : "") +
    "\n\nEs una simulación: no se reserva ni se cobra nada."
  )
}
