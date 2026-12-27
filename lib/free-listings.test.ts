import { it, expect } from "vitest"
import { listingInput, validPhoto } from "./free-listings"
function input() {
  const f = new FormData()
  for (const [k, v] of Object.entries({
    name: "Las Sierras",
    email: "Ana@example.test",
    whatsapp: "+54 9 351 1234567",
    locality: "Bialet",
    province: "Córdoba",
    capacity: "4",
    price: "12345,01",
    description: "Casa",
    arrival: "15:00",
    departure: "10:00",
    wifi: "on",
    contact: "on",
  }))
    f.set(k, v)
  return f
}
it("normaliza centavos y WhatsApp sin suscribir a novedades", () => {
  expect(listingInput(input())).toMatchObject({
    news: false,
    email: "ana@example.test",
    profile: { price: "1234501", whatsapp: "5493511234567", amenities: ["wifi"] },
  })
})
it.each([
  ["website", "spam"],
  ["price", "1.001"],
  ["lat", "99"],
  ["email", "hola"],
  ["capacity", "0"],
  ["departure", "25:10"],
  ["contact", ""],
])("rechaza %s inválido", (k, v) => {
  const f = input()
  if (v) f.set(k, v)
  else f.delete(k)
  expect(() => listingInput(f)).toThrow()
})
it("rechaza archivos con tipo falso o demasiado grandes", async () => {
  for (const bytes of ["<svg/>".repeat(80), new Uint8Array(500001)])
    expect(await validPhoto(new File([bytes], "foto.jpg", { type: "image/jpeg" }))).toBe(false)
})

it.each([
  "http://maps.google.com/?q=a",
  "https://google.com.example.org/maps",
  "javascript:alert(1)",
  "https://evil.test@google.com/maps",
  "https://google.com/url?q=otro",
])("descarta enlaces ajenos al mapa %s", (map) => {
  const f = input()
  f.set("map", map)
  expect(() => listingInput(f)).toThrow(/Google Maps/)
})
