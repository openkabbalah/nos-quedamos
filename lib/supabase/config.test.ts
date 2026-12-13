import { expect, it } from "vitest"
import { destination } from "./config"

it("limita el destino de autenticación al panel o a superadmin", () => {
  expect(destination("/admin")).toBe("/admin")
  for (const value of [
    "/panel",
    null,
    "//example.com",
    "https://example.com",
    "/admin/../otro",
  ]) {
    expect(destination(value)).toBe("/panel")
  }
})
