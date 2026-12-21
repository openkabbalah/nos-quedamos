export const guide = [
  [
    "calendario",
    "Calendario",
    "Elegí una celda libre para reservar o bloquear fechas. Con Hoy volvés a la fecha actual.",
  ],
  [
    "reservas",
    "Reservas",
    "Buscá por nombre o código. Abrí la ficha para revisar la estadía y los pagos.",
  ],
  [
    "tarifas",
    "Tarifas",
    "En Ajustes → Tarifas podés cambiar el precio y el mínimo de noches para fechas puntuales. El precio base se define en Tipos.",
  ],
  [
    "publicar",
    "Publicar",
    "Completá los pendientes en Inicio. Si tenés un borrador, revisalo antes de publicar. Si ya está publicado, abrí tu motor para ver cómo quedó.",
  ],
] as const
export type Step = (typeof guide)[number][0]
export function tourSteps(owner: boolean) {
  return guide.slice(0, owner ? 4 : 2)
}
export function firstStep(owner: boolean, seen: string[]) {
  if (seen.includes("saltar") || seen.includes("fin")) return undefined
  return tourSteps(owner).find(([id]) => !seen.includes(id))?.[0]
}
export type Setup = Record<
  | "perfil"
  | "ubicacion"
  | "tipos"
  | "unidades"
  | "fotos"
  | "cobro"
  | "politicas"
  | "publicado",
  boolean
>
export function checklist(s: Setup) {
  return [
    [
      "Datos del alojamiento",
      s.perfil && s.ubicacion,
      s.perfil && !s.ubicacion ? "location" : "properties",
    ],
    [
      "Tipos de unidad y precios",
      s.tipos && s.unidades,
      s.tipos && !s.unidades ? "units" : "unit_types",
    ],
    ["Fotos", s.fotos, "photos"],
    ["Seña por transferencia o Mercado Pago", s.cobro, "payment"],
    ["Políticas de cancelación", s.politicas, "policies"],
    [s.publicado ? "Ver alojamiento publicado" : "Publicar", s.publicado, "publish"],
  ] as const
}
