import type { Env } from "./flow.ts"

export function opcional(env: Env, key: string) {
  try {
    return env(key)?.trim() ?? ""
  } catch {
    return ""
  }
}
export function numeroFer(env: Env) {
  const value = opcional(env, "FER_WHATSAPP")
  return /^[1-9]\d{9,14}$/.test(value) ? value : ""
}

export type DatosAviso = {
  entrada: number | null
  consulta: string | null
  paso: string | null
  nombre: string | null
  localidad: string | null
  telefono: string
}
function breve(text: string) {
  return Array.from(
    text
      .replace(/\S+@\S+|https?:\/\/\S+|\+?\d[\d -]{6,}\d/gi, "…")
      .replace(/[\s\p{Cc}]+/gu, " ")
      .trim(),
  )
    .slice(0, 60)
    .join("")
}
export function resumenFer(d: DatosAviso, motivo: "espera" | "derivacion") {
  const lugar = [d.nombre, d.localidad].filter(Boolean).join(", ")
  const consulta = breve(d.consulta ?? "")
  const paso =
    d.paso === "tipos"
      ? "unidades"
      : d.paso === "listo"
        ? "borrador listo"
        : (d.paso ?? "inicio")
  return [
    breve(lugar || "Alojamiento sin identificar"),
    breve("Consulta: " + (consulta || "sin texto")),
    breve("Paso: " + paso),
    motivo === "espera" ? "Retomar el alta sin respuesta" : "Necesita atención personal",
    d.telefono,
  ]
}
