import { expect, it } from "vitest"
import { validColor } from "./design"
import { bookingOptions } from "./booking"

it("acepta únicamente colores hexadecimales de seis dígitos con numeral", () => {
  for (const color of ["#000000", "#aBcDEF", "#123456"]) expect(validColor(color)).toBe(true)
  for (const color of ["", "#123", "123456", "#12345678", "#gg0000", " #ffffff", "#123456 "])
    expect(validColor(color)).toBe(false)
})
it("oculta el enlace sin opciones activas ni cupos libres", () => {
  const slot = { id: "1", date: "2027-01-01", free: 0 }
  const extras = [
    {
      id: "2",
      name: "Paseo",
      price: "100",
      capacity: 1,
      kind: "slot" as const,
      slots: [slot],
    },
  ]
  expect(Object.values(bookingOptions({ extras })).some(Boolean)).toBe(false)
  slot.free = 1
  expect(bookingOptions({ extras, groups: true })).toEqual({
    slot: true,
    group: true,
    gift: false,
    wait: false,
  })
})
