// Qué muestra cada formulario y qué manda al guardar. Sin nada visual, para poder probarlo.
import { initial, parseSettings, sections, type Row, type SettingsData } from "@lib/settings"
import { localDate } from "@lib/dates"
import { coordinates } from "@lib/property-media"

export type Values = Record<string, string | string[]>

export function start(section: string, row: Row, data: SettingsData): Values {
  const values: Values = {}
  for (const [key, , spec = "text", fallback] of sections[section][1]) {
    const kind = spec.replace("!", "")
    let v = initial(row, key, kind, fallback ?? "")
    if (kind === "date" && !v && spec.endsWith("!")) v = localDate(new Date())
    if (kind === "type" && !v) v = data.unit_types?.[0]?.id ?? ""
    if (kind === "extra!" || (kind === "extra" && !v)) v = v || (data.extras?.[0]?.id ?? "")
    if (kind === "days" || kind === "types") {
      const raw = (row[key] ?? (row.conditions as Row | undefined)?.[key]) as
        unknown[] | undefined
      values[key] = (raw ?? []).map(String)
    } else values[key] = v
  }
  return values
}

export const startPoint = (row: Row) =>
  row.lat != null && row.lng != null ? `${row.lat}, ${row.lng}` : ""

export function toFields(section: string, values: Values, point: string) {
  // parseSettings espera un formulario web: alcanza con get, has y getAll.
  const form = {
    get: (k: string) => (Array.isArray(values[k]) ? values[k][0] : (values[k] ?? null)),
    getAll: (k: string) => ([] as string[]).concat(values[k] ?? []),
    has: (k: string) => values[k] === "true",
  } as unknown as FormData
  const fields = parseSettings(section, form)
  if (section === "location") {
    // La base guarda el punto del mapa en cada envío: si no va, se borra.
    const at = point.trim() ? coordinates(point.trim()) : null
    if (point.trim() && !at) throw Error("Escribí las coordenadas como: -31.98, -64.56")
    fields.lat = at?.lat ?? null
    fields.lng = at?.lng ?? null
  }
  return fields
}
