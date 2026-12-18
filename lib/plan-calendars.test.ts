import { expect, test } from "vitest"
import { calendarLinkError, shortCalendarLink } from "./plan"

test("abrevia tokens en la ruta y en parámetros sin exponer el resto del enlace", () => {
  for (const path of [
    "abcd12345678efgh.ics",
    "123.ics?s=abcd12345678efgh&other=privado",
    "export?t=abcd12345678efgh",
  ])
    expect(shortCalendarLink("https://example.test/" + path)).toBe("example.test/abcd…efgh")
  expect(shortCalendarLink("https://example.test/short.ics")).toBe("example.test/…")
  expect(shortCalendarLink("inválido")).toBe("Enlace protegido")
})

test("valida HTTPS y distingue archivos incorrectos de exportaciones sin extensión", () => {
  for (const value of [
    "http://example.test",
    "https://user:pass@example.test",
    "https://mal enlace",
    "mal",
  ])
    expect(calendarLinkError(value)).toContain("https://")
  expect(calendarLinkError("https://example.test/lista.pdf?a=1")).toContain(".ics")
  expect(calendarLinkError("https://ical.booking.com/v1/export?t=abc")).toBeUndefined()
  expect(calendarLinkError("https://example.test/123.ics?s=abc")).toBeUndefined()
})
