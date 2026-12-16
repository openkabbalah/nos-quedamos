import { pesos } from "./money"

export type Markups = {
  ota_booking_markup?: number | null
  ota_airbnb_markup?: number | null
}

export function comparison(p: Markups, lodging?: string) {
  const platforms = [
    { name: "Booking", markup: p.ota_booking_markup },
    { name: "Airbnb", markup: p.ota_airbnb_markup },
  ].flatMap(({ name, markup }) =>
    markup == null ? [] : [{ name, bps: Math.round(markup * 100) }],
  )
  if (!platforms.length) return null
  const max = Math.max(...platforms.map(({ bps }) => bps))
  const percent = Math.round((100 * max) / (10000 + max))
  const badge = "Hasta " + percent + "% menos que en " + platforms.map((x) => x.name).join("/")
  // Centavos × puntos básicos. Redondear una sola vez, al peso más cercano.
  const amount = (bps: number) =>
    pesos(((BigInt(lodging ?? "0") * BigInt(bps) + 500000n) / 1000000n) * 100n)
  return {
    badge,
    saving: amount(max),
    prices: platforms.map(({ name, bps }) => name + " " + amount(10000 + bps)).join(" · "),
  }
}
