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
