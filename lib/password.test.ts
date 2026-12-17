import { expect, it } from "vitest"
import { passwordError, rateLimited } from "./password"
it("valida longitud, confirmación y claves comunes", () => {
  for (const p of [
    "123456789",
    "1234567890",
    "Contraseña123!",
    "password123",
    "qwertyuiop",
    "aaaaaaaaaa",
    "P@ssw0rd123!",
  ])
    expect(passwordError(p, p)).toBeTruthy()
  expect(passwordError("Lago en julio", "Lago en junio")).toMatch(/coinciden/)
  expect(passwordError("Lago en julio", "Lago en julio")).toBe("")
})
it("reconoce límites de Supabase", () => {
  expect(rateLimited({ status: 429 })).toBe(true)
  expect(rateLimited({ code: "over_email_send_rate_limit" })).toBe(true)
  expect(rateLimited({ status: 400 })).toBe(false)
})
