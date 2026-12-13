import { describe, expect, it } from "vitest"
import { toIcs } from "./plan"

describe("toIcs", () => {
  it("exporta fechas de día completo con salida libre", () => {
    const ics = toIcs("Alma; B1", [{ id: "x", start: "2027-01-16", end: "2027-01-21" }])
    expect(ics).toContain("DTSTART;VALUE=DATE:20270116")
    expect(ics).toContain("DTEND;VALUE=DATE:20270121")
    expect(ics).toContain("X-WR-CALNAME:Alma  B1")
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR")
  })
})
