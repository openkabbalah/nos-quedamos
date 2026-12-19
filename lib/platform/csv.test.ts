import { it, expect } from "vitest"
import { parse } from "./csv"
it("mantiene centavos y campos entrecomillados", () => {
  expect(
    parse('unit;type;capacity;price\nA;"Doble; Patio";2;30000,25', true)[0],
  ).toMatchObject({ price: "3000025", type: "Doble; Patio" })
  expect(() => parse("unit,type\nA,Doble")).toThrow()
})

it.each([
  ["2027-02-29", "2027-03-01", "0"],
  ["2028-02-29", "2028-02-29", "0"],
  ["2028-02-29", "2028-03-01", "100.01"],
])("rechaza antes de importar fechas o saldo inválidos %s %s %s", (start, end, paid) => {
  expect(() =>
    parse(
      "code,unit,name,email,phone,check_in,check_out,adults,total,paid,status,channel\n" +
        ["R1", "B1", "Ana", "", "", start, end, 1, 100, paid, "confirmed", "direct"].join(","),
    ),
  ).toThrow()
})
