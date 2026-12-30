import { expect, test } from "vitest"
import { gap, pick } from "./offer-calendar"

const busy = new Set(["2027-02-05", "2027-02-06"])

test("elige entrada y salida sin atravesar noches ocupadas", () => {
  const start = pick({ from: "", to: "" }, "2027-02-02", busy)
  expect(pick(start, "2027-02-05", busy)).toEqual({ from: "2027-02-02", to: "2027-02-05" })
  expect(pick(start, "2027-02-08", busy)).toEqual({ from: "2027-02-08", to: "" })
  expect(pick(start, "2027-02-06", busy)).toEqual(start)
})
test("sugiere el primer hueco de dos noches o más", () => {
  expect(gap("2027-02-01", busy)).toEqual({ from: "2027-02-02", to: "2027-02-05" })
})
test("con el calendario vacío sugiere cuatro noches", () => {
  expect(gap("2027-02-01", new Set())).toEqual({ from: "2027-02-02", to: "2027-02-06" })
})
