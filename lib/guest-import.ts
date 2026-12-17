import { fields, labels, normalizeGuest, phoneKey, type Field } from "./guests"
import type { Guest } from "./reports"
export const maxBytes = 2 * 1024 * 1024
export const columns = fields.slice(0, 5)
export type Mapping = Record<string, number>
export type Issue = { row: number; name: string; reason: string; duplicate: boolean }
export type Sheet = { headers: string[]; rows: string[][] }
export function parseCSV(source: string) {
  const text = source.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n")
  const sep = text.split("\n", 1)[0].includes(";") ? ";" : ","
  const table: string[][] = []
  let row: string[] = [],
    value = "",
    quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        value += '"'
        i++
      } else if (quoted || !value) quoted = !quoted
      else value += c
    } else if (!quoted && (c === sep || c === "\n")) {
      row.push(value.trim())
      value = ""
      if (c === "\n") {
        table.push(row)
        row = []
      }
    } else value += c
  }
  if (quoted) throw Error("Hay comillas sin cerrar en el CSV.")
  if (row.length || value) table.push([...row, value.trim()])
  return table
}
export function sheetData(table: string[][]): Sheet {
  const [headers, ...rows] = table
  if (!headers?.some(Boolean) || !rows.some((r) => r.some(Boolean)))
    throw Error("El archivo necesita encabezados y al menos un cliente.")
  if (rows.length > 2000) throw Error("El máximo es de 2.000 filas de datos.")
  return { headers, rows }
}
export function detect(headers: string[]): Mapping {
  const aliases: Record<Field, string[]> = {
    name: ["nombre y apellido", "name", "cliente", "huesped"],
    phone: ["telefono", "celular", "phone", "movil", "whats app"],
    email: ["correo", "correo electronico", "e-mail"],
    dni: ["documento", "nro documento"],
    notes: ["observaciones", "notes"],
    preferences: [],
  }
  return Object.fromEntries(
    columns.map((f) => [
      f,
      headers.findIndex((h) =>
        [labels[f].toLowerCase(), ...aliases[f]].includes(
          h.trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu, ""),
        ),
      ),
    ]),
  )
}
function keys(g: Omit<Guest, "guest">) {
  return [
    g.email?.trim().toLowerCase(),
    phoneKey(g.phone ?? ""),
    g.dni?.replace(/\D/g, ""),
  ].flatMap((v, i) => (v ? [i + ":" + v] : []))
}
export function preview(sheet: Sheet, map: Mapping, guests: Guest[]) {
  const known = new Set(guests.flatMap(keys)),
    seen = new Set<string>()
  const issues: Issue[] = [],
    valid: { row: number; data: Record<string, string> }[] = []
  sheet.rows.forEach((cells, i) => {
    const row = i + 2
    const data = Object.fromEntries(columns.map((f) => [f, cells[map[f]] ?? ""]))
    try {
      if (cells.length !== sheet.headers.length)
        throw Error("Cantidad de columnas incorrecta.")
      const identifiers = keys(normalizeGuest(data))
      const reason = identifiers.some((k) => known.has(k))
        ? "Ya existe en Clientes"
        : identifiers.some((k) => seen.has(k))
          ? "Repetido en el archivo"
          : ""
      if (reason) issues.push({ row, name: data.name, reason, duplicate: true })
      else {
        valid.push({ row, data })
        identifiers.forEach((k) => seen.add(k))
      }
    } catch (e) {
      issues.push({
        row,
        name: data.name,
        reason: e instanceof Error ? e.message : "Datos inválidos",
        duplicate: false,
      })
    }
  })
  return { issues, valid }
}
