import { expect, test } from "vitest"
import { monthlyCommission } from "./ambassadors"

test.each([
  ["base", 1, 14700],
  ["pro", 1, 23700],
  ["base", 50, 735000],
  ["pro", 50, 1185000],
  ["base", 100, 1470000],
  ["pro", 100, 2370000],
] as const)("comisión mensual del plan %s con %i alojamientos", (plan, count, result) => {
  expect(monthlyCommission(plan, count)).toBe(result)
})
