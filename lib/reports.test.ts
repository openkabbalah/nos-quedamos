import { describe, expect, it } from "vitest"
import { clients, csv, previous, metrics, type Reservation } from "./reports"
const b: Reservation = {
  id: "1",
  name: "Eva",
  code: "A",
  guest: "g1",
  email: "Eva@example.test",
  phone: null,
  start: "2028-02-28",
  end: "2028-03-01",
  created: "2028-02-26T02:30:00Z",
  channel: "direct",
  coupon: "VIAJE",
  status: "completed",
  pets: 1,
  people: 3,
  notes: null,
  preferences: null,
  verify: false,
  checkin: true,
  total: "12001",
  discount: "2000",
  paid: "12001",
  units: [
    { id: "A", prices: ["2000", "4000"] },
    { id: "B", prices: ["2000", "2000"] },
  ],
  messages: [],
}
const units = ["A", "B"].map((id) => ({ id, name: id, type: "Doble", cleaning: "ready" }))
const report = {
  rows: [b, { ...b, status: "cancelled" }],
  holds: 0,
  holidays: [],
  blocks: [{ unit: "A", start: "2028-03-01", end: "2028-03-02" }],
}
describe("Informes", () => {
  it("separa alojamiento de adicionales, cuenta la reserva una vez y descuenta bloqueos", () => {
    const m = metrics(report, units, b.start, b.end)
    expect(m).toMatchObject({
      bookings: 1,
      nights: 4,
      available: 5,
      occupancy: 80,
      revenue: 12001n,
      adr: 2000n,
      revpar: 1600n,
      lead: 3,
      length: 2,
    })
    expect(m.channels.get("direct")).toBe(1)
    expect(m.coupons.get("VIAJE")).toBe(1)
  })
  it("prorratea por noche y unidad sin perder centavos", () => {
    const a = metrics(report, units, b.start, "2028-02-29", "A")
    expect(a.revenue + metrics(report, units, b.start, b.end, "B").revenue).toBe(12001n)
    expect(metrics(report, units, b.start, b.start, "A").adr).toBe(1600n)
    expect(metrics(report, units, b.end, b.end).nights).toBe(0)
    expect(previous("2028-02-29")).toBe("2027-02-28")
  })
  it("agrupa contactos sin contar cancelaciones como visitas", () => {
    expect(
      clients([...report.rows, { ...b, guest: "g2", email: "eva@example.test" }])[0],
    ).toMatchObject({ stays: 2, spent: 24002n })
  })
  it("escapa comillas, saltos y fórmulas al exportar", () => {
    expect(csv([['A";B\nC', "=5+2"]])).toBe('"A"";B\nC";"\'=5+2"')
  })
})

it("incluye huéspedes sin estadías sin alterar las métricas", () => {
  const guests = [{ ...b, guest: "sin-reserva", name: "Ana", email: null }]
  const full = { ...report, guests }
  expect(clients(full.rows, guests).at(-1)).toMatchObject({
    contact: { name: "Ana" },
    stays: 0,
    spent: 0n,
    bookings: [],
  })
  expect(metrics(full, units, b.start, b.end)).toEqual(metrics(report, units, b.start, b.end))
})
