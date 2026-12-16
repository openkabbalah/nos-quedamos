import { it, expect } from "vitest"
import { comparison } from "./ota"

it("omite el comparador si no hay declaraciones", () => {
  expect(comparison({ ota_booking_markup: null, ota_airbnb_markup: null }, "12345")).toBeNull()
  expect(comparison({})).toBeNull()
})
it("calcula el descuento sobre la plataforma más cara", () => {
  expect(comparison({ ota_booking_markup: 25, ota_airbnb_markup: 12.5 }, "24000000")).toEqual({
    badge: "Hasta 20% menos que en Booking/Airbnb",
    saving: "$ 60.000",
    prices: "Booking $ 300.000 · Airbnb $ 270.000",
  })
})
it("redondea los importes al peso y solo nombra la plataforma declarada", () => {
  expect(comparison({ ota_airbnb_markup: 12.5 }, "10000")).toEqual({
    badge: "Hasta 11% menos que en Airbnb",
    saving: "$ 13",
    prices: "Airbnb $ 113",
  })
})
it("respeta cero como porcentaje declarado", () => {
  expect(comparison({ ota_booking_markup: 0 }, "10049")).toEqual({
    badge: "Hasta 0% menos que en Booking",
    saving: "$ 0",
    prices: "Booking $ 100",
  })
})
