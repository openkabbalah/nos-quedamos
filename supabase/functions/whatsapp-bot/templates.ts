export const templates = ["seguimiento_prueba", "prueba_por_vencer", "bienvenida"] as const
export function contenido(
  at: number,
  now: number,
  text: string,
  template?: (typeof templates)[number],
) {
  if (template && templates.includes(template))
    return { type: "template", template: { name: template, language: { code: "es_AR" } } }
  if (now - at >= 86400000 || at > now) return null
  return { type: "text", text: { body: text } }
}

export type PlantillaPrueba = Exclude<(typeof templates)[number], "bienvenida">

// La RPC valida el día hábil de Córdoba y devuelve el cierre de ese mismo día.
export function turnoValido(
  nombre: PlantillaPrueba,
  entrada: number,
  cierre: number,
  ahora: number,
) {
  return (
    ahora >= cierre - 13 * 3600000 &&
    ahora < cierre &&
    (nombre === "prueba_por_vencer" ||
      (nombre === "seguimiento_prueba" && ahora - entrada > 86400000))
  )
}
