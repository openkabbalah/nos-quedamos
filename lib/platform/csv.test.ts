import { it, expect } from "vitest"
import { parse } from "./csv"
it("mantiene centavos y campos entrecomillados", () => {
  expect(
    parse('unit;type;capacity;price\nA;"Doble; Patio";2;30000,25', true)[0],
  ).toMatchObject({ price: "3000025", type: "Doble; Patio" })
  expect(() => parse("unit,type\nA,Doble")).toThrow()
})
