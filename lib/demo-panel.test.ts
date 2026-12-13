import { describe, expect, it } from "vitest"
import { demoData } from "./demo-panel"

const input = {
  token: "b61fe17d-454c-4a5a-96ef-e013dc4a894c",
  today: "2027-01-10",
  property: { id: "p", name: "Cabañas de prueba", slug: "prueba" },
  types: [
    { id: "t1", name: "Cabaña", capacity: 4, base_price: 9000000 },
    { id: "t2", name: "Monoambiente", capacity: 2, base_price: "6500000" },
  ],
  units: [
    { id: "u1", name: "Cabaña 1", unit_type_id: "t1" },
    { id: "u2", name: "Cabaña 2", unit_type_id: "t1" },
    { id: "u3", name: "Monoambiente 3", unit_type_id: "t2" },
  ],
  templates: [],
  holidays: [{ day: "2027-02-08", name: "Carnaval", long_weekend: true }],
}

describe("panel de muestra", () => {
  it("genera siempre los mismos datos para la misma demo", () => {
    expect(demoData(input)).toEqual(demoData(input))
  })
  it("no superpone reservas en una unidad y congela un precio por noche", () => {
    const { calendar, details } = demoData(input)
    expect(calendar.bookings.length).toBeGreaterThan(10)
    for (const u of input.units) {
      const stays = calendar.bookings.filter((b) => b.unit === u.id)
      for (let i = 1; i < stays.length; i++)
        expect(stays[i].start >= stays[i - 1].end).toBe(true)
    }
    for (const b of calendar.bookings) {
      const nights = (Date.parse(b.end) - Date.parse(b.start)) / 86400000
      expect(details[b.id].units[0].prices).toHaveLength(nights)
    }
  })
  it("marca estados coherentes con la fecha", () => {
    const { calendar } = demoData(input)
    for (const b of calendar.bookings) {
      if (b.end <= input.today) expect(b.status).toBe("completed")
      else if (b.start <= input.today) expect(b.status).toBe("in_house")
      else expect(["confirmed", "pending"]).toContain(b.status)
    }
  })
})
