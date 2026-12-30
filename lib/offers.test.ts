import { describe, expect, it } from "vitest"
import type { PublicOffer } from "@/app/ofertas/types"
import { dateRange, group, matches, parseDetails, pills, saving, weekend } from "./offers"

const offer = (more: Partial<PublicOffer>): PublicOffer => ({
  id: "1",
  offer: "a",
  name: "Cabaña",
  locality: "Nono",
  guests: 4,
  photo: null,
  from: "2027-01-19",
  to: "2027-01-27",
  normal: 59000,
  price: 53100,
  ...more,
})

describe("Fechas Libres", () => {
  it("calcula el ahorro con el mínimo de noches sin pasar la fecha", () => {
    expect(saving(offer({}))).toBe(17700)
    expect(saving(offer({ details: { minNights: 5 } }))).toBe(29500)
    expect(saving(offer({ to: "2027-01-21", details: { minNights: 5 } }))).toBe(11800)
  })
  it("agrupa por alojamiento y ordena por ahorro", () => {
    const cards = group([
      offer({}),
      offer({ id: "2" }),
      offer({ id: "3", offer: "b", price: 40000 }),
    ])
    expect(cards.map((c) => [c.best.offer, c.dates.length])).toEqual([
      ["b", 1],
      ["a", 2],
    ])
  })
  it("filtra por mes y fin de semana", () => {
    const today = "2026-12-30"
    expect(weekend(today)).toEqual({ from: "2027-01-01", to: "2027-01-03" })
    expect(weekend("2027-01-03")).toEqual({ from: "2027-01-01", to: "2027-01-03" })
    expect(matches(offer({ to: "2027-02-01" }), "2027-02", today)).toBe(false)
    expect(matches(offer({ from: "2027-01-02" }), "finde", today)).toBe(true)
    expect(pills([offer({})], today).map((p) => p.label)).toEqual(["Todas", "Enero"])
    expect(dateRange({ from: "2026-12-31", to: "2027-01-05" })).toBe(
      "31 de diciembre al 5 de enero",
    )
  })
  it("descarta enlaces y valores que no conoce", () => {
    const form = new FormData()
    form.set("kind", "Castillo")
    form.append("amenity", "Pileta")
    form.append("amenity", "Helipuerto")
    form.set("maps", "https://ejemplo.com/mapa")
    form.set("instagram", "https://www.instagram.com/mi.cabana/?hl=es")
    expect(parseDetails(form)).toEqual({ amenities: ["Pileta"], instagram: "mi.cabana" })
  })
})
