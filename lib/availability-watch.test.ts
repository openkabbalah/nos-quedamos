import { it, expect } from "vitest"
import { watchPayload, watchGroup } from "./availability-watch"

const stay = {
  propertyId: "10000000-0000-4000-8000-000000000001",
  checkIn: "2030-01-02",
  checkOut: "2030-01-04",
  adults: 2,
  children: 1,
  babies: 1,
  pets: 1,
  extras: [],
  coupon: "NO",
}
const before = new Date("2030-01-02T02:59:59Z")
function form() {
  const f = new FormData()
  f.set("name", " Sol ")
  f.set("email", " SOL@Example.test ")
  f.set("consent", "yes")
  return f
}
it("limita la solicitud a la búsqueda, normaliza el contacto y vence a medianoche de Córdoba", () => {
  const data = watchPayload(stay, form(), before)
  expect(data).toMatchObject({
    name: "Sol",
    email: "sol@example.test",
    consent: true,
    children: 1,
    babies: 1,
    pets: 1,
  })
  expect(data).not.toHaveProperty("coupon")
  expect(data).not.toHaveProperty("extras")
  expect(watchPayload(stay, form(), new Date("2030-01-02T03:00:00Z"))).toBeNull()
})
it.each([
  ["email", "sin arroba"],
  ["name", " "],
  ["consent", "no"],
  ["website", "spam"],
])("rechaza %s inválido", (key, value) => {
  const f = form()
  f.set(key, value)
  expect(watchPayload(stay, f, before)).toBeNull()
})
it("rechaza fechas y grupos inválidos", () => {
  for (const change of [
    { checkOut: stay.checkIn },
    { checkOut: "2030-02-30" },
    { checkOut: "2032-01-01" },
    { adults: 0 },
    { children: -1 },
    { babies: 0.5 },
  ])
    expect(watchPayload({ ...stay, ...change }, form(), before)).toBeNull()
})
it("restaura la composición del grupo desde el enlace sin cambiar la búsqueda normal", () => {
  expect(watchGroup({ ninos: "2", bebes: "1", mascotas: "1" }, 2)).toEqual({
    children: 2,
    babies: 1,
    pets: 1,
  })
  expect(watchGroup({}, 1)).toEqual({ children: 0, babies: 0, pets: 0 })
})
