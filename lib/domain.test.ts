import { expect, it } from "vitest"
import { localDate, nights } from "./dates"
import { pesos } from "./money"
it("usa el día de Córdoba cerca de medianoche", () => {
  expect(localDate(new Date("2026-01-01T02:59:59Z"))).toBe("2025-12-31")
  expect(localDate(new Date("2026-01-01T03:00:00Z"))).toBe("2026-01-01")
})
it("cuenta noches sin incluir la salida", () => {
  expect(nights("2024-02-28", "2024-03-01")).toBe(2)
  expect(() => nights("2025-02-29", "2025-03-05")).toThrow()
  expect(() => nights("2025-03-05", "2025-03-05")).toThrow()
})
it("formatea centavos sin perder precisión", () => {
  expect(pesos(1234500n)).toBe("$ 12.345")
  expect(pesos(900719925474099305n)).toBe("$ 9.007.199.254.740.993,05")
})
