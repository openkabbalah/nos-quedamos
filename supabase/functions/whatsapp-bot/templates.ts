export const templates = [
  "alta_incompleta",
  "seguimiento_prueba",
  "prueba_por_vencer",
  "bienvenida",
  "aviso_lead_fer",
] as const
export function contenido(
  at: number,
  now: number,
  text: string,
  template?: (typeof templates)[number],
  params: string[] = [],
) {
  if (template && templates.includes(template))
    return {
      type: "template",
      template: {
        name: template,
        language: { code: "es_AR" },
        ...(params.length
          ? {
              components: [
                {
                  type: "body",
                  parameters: params.map((value) => ({ type: "text", text: limpiar(value) })),
                },
              ],
            }
          : {}),
      },
    }
  if (now - at >= 86400000 || at > now) return null
  return { type: "text", text: { body: text } }
}

export type PlantillaPrueba = Exclude<
  (typeof templates)[number],
  "bienvenida" | "aviso_lead_fer"
>

export type DatosPlantilla = {
  nombre_contacto: string | null
  nombre_alojamiento: string | null
  trial_fin: string | null
}

// Posiciones del cuerpo en es_AR, en orden desde {{1}}.
const orden = {
  alta_incompleta: ["nombre_contacto"],
  seguimiento_prueba: ["nombre_contacto", "nombre_alojamiento"],
  prueba_por_vencer: ["nombre_contacto", "trial_fin"],
} as const satisfies Record<PlantillaPrueba, readonly (keyof DatosPlantilla)[]>

function limpiar(value: string | null) {
  return Array.from((value ?? "").replace(/[\s\p{Cc}]+/gu, " ").trim())
    .slice(0, 60)
    .join("")
    .trimEnd()
}

function fecha(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return ""
  // trial_fin es una fecha civil. El mediodía UTC conserva el día en Córdoba.
  const date = new Date(value + "T12:00:00Z")
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) return ""
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Cordoba",
    day: "numeric",
    month: "long",
  }).format(date)
}

export function parametros(nombre: PlantillaPrueba, datos: DatosPlantilla) {
  const params = orden[nombre].map((campo) => {
    if (campo === "nombre_contacto")
      return limpiar(datos.nombre_contacto).split(" ")[0] || "buenas"
    if (campo === "trial_fin") return fecha(datos.trial_fin)
    return limpiar(datos[campo])
  })
  return params.every(Boolean) ? params : null
}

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
      ((nombre === "seguimiento_prueba" || nombre === "alta_incompleta") &&
        ahora - entrada > 86400000))
  )
}

// Utilidad, es_AR. Los saltos van en el cuerpo aprobado, nunca dentro de las variables.
export function avisoLead(
  at: number | null,
  now: number,
  lineas: string[],
  aprobada: boolean,
) {
  if (at !== null && at <= now && now - at < 86400000)
    return contenido(at, now, lineas.join("\n"))
  return aprobada ? contenido(0, now, "", "aviso_lead_fer", lineas) : null
}
