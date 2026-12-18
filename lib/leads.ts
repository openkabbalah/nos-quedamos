import { localDate, timeZone } from "./dates"
export const etapas = {
  nuevo: "Nuevo",
  calificado: "Calificado",
  prueba_activa: "Prueba activa",
  por_vencer: "Por vencer",
  cliente: "Cliente",
  perdido: "Perdido",
}
export const origenes = ["manual", "bot", "anuncio", "referido"]
export type Etapa = keyof typeof etapas
export type Lead = {
  id: string
  nombre_contacto: string | null
  nombre_alojamiento: string | null
  localidad: string | null
  whatsapp: string
  origen: string
  etapa: Etapa
  created_at: string
  ultimo_contacto: string | null
  proximo_seguimiento: string | null
  trial_fin: string | null
  pendiente_desde: string | null
}
export function filtrar<
  T extends Pick<
    Lead,
    "nombre_contacto" | "nombre_alojamiento" | "localidad" | "whatsapp" | "etapa"
  >,
>(rows: T[], etapa: string, query: string) {
  const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  const q = normal(query.trim())
  const digits = q.replace(/\D/g, "")
  return rows.filter(
    (r) =>
      (!etapa || r.etapa === etapa) &&
      ([r.nombre_contacto, r.nombre_alojamiento, r.localidad].some((s) =>
        normal(s ?? "").includes(q),
      ) ||
        (!!digits && /^[+()\s.\d-]+$/.test(q) && r.whatsapp.includes(digits))),
  )
}
export function alertas(l: Lead, now: number) {
  const today = localDate(new Date(now))
  const open = !["perdido", "cliente"].includes(l.etapa)
  return [
    open &&
      l.pendiente_desde &&
      now - Date.parse(l.pendiente_desde) > 86400000 &&
      "Sin respuesta hace más de 24 h",
    l.etapa === "por_vencer" &&
      (l.trial_fin && l.trial_fin < today ? "Prueba vencida" : "Prueba por vencer"),
    open && l.proximo_seguimiento && l.proximo_seguimiento <= today && "Seguimiento pendiente",
  ]
    .filter(Boolean)
    .join(" · ")
}
export function fecha(s: string | null) {
  if (!s) return "—"
  return s.length === 10
    ? s.split("-").reverse().join("/")
    : new Date(s).toLocaleString("es-AR", { timeZone, dateStyle: "short", timeStyle: "short" })
}
