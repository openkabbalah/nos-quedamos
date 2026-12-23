import { describe, expect, it } from "vitest"
import { arrivalSheet, sheetColors, sheetValues } from "./arrival-sheet"
import type { Detail } from "./panel"

const booking = {
  name: "Ana <Prueba>",
  start: "2026-12-12",
  end: "2026-12-14",
  adults: 2,
  children: 0,
  babies: 0,
  total: "16250000",
  paid: "6500000",
  balance: "9750000",
  whatsapp: "+5493510000000",
  dni: "30000000",
  country: "Argentina",
  province: "Córdoba",
  city: "Ciudad Ejemplo",
  address: "Calle Ejemplo 100",
  units: [{ id: "u", name: "Bungalow Estándar", prices: ["6500000", "6500000"] }],
  extras: [{ name: "Late check out", price: "3250000", quantity: 1, at: null }],
} as unknown as Detail

describe("ficha de ingreso", () => {
  it("completa los datos de la estadía y del titular", () => {
    expect(sheetValues(booking)).toMatchObject({
      nights: "2",
      rate: "$ 65.000",
      late: "$ 32.500",
      total: "$ 162.500",
      deposit: "$ 65.000",
      balance: "$ 97.500",
      document: "30000000",
      address: "Calle Ejemplo 100, Ciudad Ejemplo, Córdoba",
    })
  })
  it("sin pagos deja la seña en blanco y el saldo es el total", () => {
    const v = sheetValues({ ...booking, paid: "0", balance: "1" })
    expect([v.deposit, v.balance]).toEqual(["", "$ 162.500"])
  })
  it("escapa el texto y usa media hoja A4", () => {
    const html = arrivalSheet(booking, "Alma Calma")
    expect(html).not.toContain("<Prueba>")
    expect(html).toContain("size:A5 portrait")
    expect(html).toContain("Temporada 2027")
    expect(html).toContain("Potenciado por nosquedamos.com.ar")
  })
  it("usa el color del alojamiento o el de Nos Quedamos", () => {
    expect(sheetColors(null).main).toBe("#0B2A33")
    expect(sheetColors("#2d3a2e")).toMatchObject({ line: "#2d3a2e", on: "#ffffff" })
    expect(sheetColors("#ffe066").on).toBe("#111111")
  })
})
