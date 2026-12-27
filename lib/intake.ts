import { services } from "./directory"
export const lodgingTypes = [
  "Cabaña",
  "Bungalow",
  "Departamento",
  "Casa",
  "Posada",
  "Hotel",
  "Hostería",
  "Camping",
  "Otro",
]
export const collections = ["Transferencia", "Mercado Pago", "Ambas", "A definir"]
export const questions = {
  kind: "Tipo",
  locality: "Localidad",
  province: "Provincia",
  units: "Unidades",
  capacity: "Personas por unidad",
  price: "Precio por noche ($)",
  deposit: "Seña (%)",
  collection: "Cobro",
}
export type Answers = Record<keyof typeof questions, string>
const read = (data: FormData, key: string) => String(data.get(key) ?? "").trim()

export function trialAnswers(data: FormData): Answers | null {
  const answers = Object.fromEntries(
    Object.keys(questions).map((k) => [k, read(data, k)]),
  ) as Answers
  const { kind, locality, province, units, capacity, price, deposit, collection } = answers
  if (
    !lodgingTypes.includes(kind) ||
    !collections.includes(collection) ||
    !locality ||
    !province ||
    locality.length > 100 ||
    province.length > 100 ||
    !/^[1-9]\d{0,3}$/.test(units) ||
    !/^[1-9]\d{0,2}$/.test(capacity) ||
    !/^[1-9]\d{0,8}$/.test(price) ||
    !/^([0-9]|[1-9]\d|100)$/.test(deposit)
  )
    return null
  return answers
}

export function descriptionFor(data: FormData) {
  const kind = read(data, "kind"),
    capacity = read(data, "capacity")
  const extras = Object.entries(services)
    .filter(([key]) => data.has(key))
    .map(([, v]) => v)
  return [
    `${kind === "Otro" ? "Alojamiento" : kind} en ${read(data, "locality")}, ${read(data, "province")}, para hasta ${capacity} ${capacity === "1" ? "persona" : "personas"}.`,
    extras.length ? "Incluye " + extras.join(", ") + "." : "",
    data.has("pets") ? "Aceptamos mascotas." : "",
    `Entrada a las ${read(data, "arrival")} y salida a las ${read(data, "departure")}.`,
  ]
    .filter(Boolean)
    .join(" ")
}
