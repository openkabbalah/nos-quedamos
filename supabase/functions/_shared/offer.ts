// Validación común de Fechas Libres para la web y el bot.
export type OfferDate = { from: string; to: string; normal: number; price: number }
export const maxDates = 5
export const today = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Cordoba" })
export function dateError(d: Partial<OfferDate>): string | null {
  if (!d.from || !d.to || !/^\d{4}-\d\d-\d\d$/.test(d.from) || !/^\d{4}-\d\d-\d\d$/.test(d.to))
    return "Elegí las dos fechas."
  if (d.from < today()) return "La fecha de entrada ya pasó."
  const nights = (Date.parse(d.to) - Date.parse(d.from)) / 86_400_000
  if (!(nights >= 1 && nights <= 60)) return "La salida tiene que ser posterior a la entrada."
  if (Date.parse(d.from) - Date.parse(today()) > 365 * 86_400_000)
    return "Publicá fechas de los próximos 12 meses."
  if (!Number.isInteger(d.normal) || !d.normal || d.normal > 100_000_000)
    return "Revisá el precio normal."
  if (!Number.isInteger(d.price) || !d.price || d.price >= d.normal)
    return "El precio de oferta tiene que ser menor al normal."
  return null
}
export const discount = (d: Pick<OfferDate, "normal" | "price">) =>
  Math.round((1 - d.price / d.normal) * 100)
export const shortDate = (date: string) => date.slice(8, 10) + "/" + date.slice(5, 7)
export const money = (n: number) => "$ " + n.toLocaleString("es-AR")
