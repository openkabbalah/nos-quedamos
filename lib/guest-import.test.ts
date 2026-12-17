import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { guestMatches, normalizeGuest, phoneKey } from "./guests"
import { detect, parseCSV, preview, sheetData } from "./guest-import"
it("unifica WhatsApp argentino, DNI y correo", () => {
  for (const phone of ["0351 15-5550101", "3515550101", "+54 9 351 5550101", "00543515550101"])
    expect(phoneKey(phone)).toBe("5493515550101")
  expect(
    normalizeGuest({ name: " Eva ", email: " EVA@example.test ", dni: "30.000.001" }),
  ).toMatchObject({ name: "Eva", email: "eva@example.test", dni: "30000001" })
})
it("lee CSV con BOM, comillas y líneas dentro de una celda", () => {
  expect(parseCSV('\ufeffnombre;notas\r\nEva;"Una ""nota""\ny otra"')).toEqual([
    ["nombre", "notas"],
    ["Eva", 'Una "nota"\ny otra'],
  ])
  expect(() => sheetData(Array(2002).fill(["A"]))).toThrow(/2.000/)
})
it("omite duplicados por cualquier identificador sin contar campos vacíos", () => {
  const sheet = sheetData(parseCSV(readFileSync("docs/clientes-ejemplo.csv", "utf8")))
  const map = detect(sheet.headers)
  const d = preview(sheet, map, [])
  expect(d.valid.map((v) => v.row)).toEqual([2, 3, 9])
  expect(d.issues.filter((i) => i.duplicate).map((i) => i.row)).toEqual([4, 5, 6])
  expect(d.issues.filter((i) => !i.duplicate).map((i) => i.row)).toEqual([7, 8])
  const guest = { guest: "1", ...normalizeGuest(d.valid[0].data) }
  expect(preview(sheet, map, [guest]).valid).toHaveLength(2)
  expect(guestMatches(guest, "0351 15 5550101")).toBe(true)
  expect(() => normalizeGuest(guest)).toThrow(/externa/)
})
