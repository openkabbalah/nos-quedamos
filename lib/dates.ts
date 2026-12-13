export const timeZone = "America/Argentina/Cordoba"
export const localTime = new Intl.DateTimeFormat("es-AR", {
  timeZone,
  timeStyle: "medium",
  hourCycle: "h23",
})
export function localDate(instant: Date) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone }).format(instant)
}

function day(value: string) {
  const stamp = Date.parse(value + "T00:00:00Z")
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== value)
    throw new RangeError("Fecha inválida")
  return stamp / 86400000
}

export function nights(checkIn: string, checkOut: string) {
  const count = day(checkOut) - day(checkIn)
  if (count < 1) throw new RangeError("La salida debe ser posterior a la llegada")
  return count
}
