import { describe, expect, it } from "vitest"
import { readCalendar, toIcs } from "./plan"

describe("toIcs", () => {
  it("exporta fechas de día completo con salida libre", () => {
    const ics = toIcs("Alma; B1", [{ id: "x", start: "2027-01-16", end: "2027-01-21" }])
    expect(ics).toContain("DTSTART;VALUE=DATE:20270116")
    expect(ics).toContain("DTEND;VALUE=DATE:20270121")
    expect(ics).toContain("X-WR-CALNAME:Alma  B1")
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR")
  })
})

it("rechaza descargas parciales o grandes aunque empiecen con un calendario completo", async () => {
  const empty = "BEGIN:VCALENDAR\r\nEND:VCALENDAR"
  expect(await readCalendar(new Response(empty))).toBe(empty)
  expect(await readCalendar(new Response(empty, { status: 206 }))).toBeNull()
  const limit = empty.padEnd(2_000_000)
  expect((await readCalendar(new Response(limit)))?.length).toBe(2_000_000)
  expect(await readCalendar(new Response(limit + "x"))).toBeNull()
})
