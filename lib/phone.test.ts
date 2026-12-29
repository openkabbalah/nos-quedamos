import { describe, expect, it } from "vitest"
import { whatsappNumber } from "./phone"

describe("whatsappNumber", () => {
  it.each([
    "3572758509",
    "9 3572 758509",
    "03572 15-758509",
    "3572 15 758509",
    "54 9 3572 758509",
    "+54 3572 758509",
  ])("corrige %s", (typed) => {
    expect(whatsappNumber("+54", typed)).toBe("+5493572758509")
  })
  it.each(["357275850", "9357275850", "35727585091", "758509"])("rechaza %s", (typed) => {
    expect(whatsappNumber("+54", typed)).toBeNull()
  })
  it("no toca números de otros países", () => {
    expect(whatsappNumber("+598", "94 123 456")).toBe("+59894123456")
  })
})
