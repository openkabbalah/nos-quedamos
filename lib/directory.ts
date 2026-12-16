import type { Markups } from "./ota"
export const services = {
  pileta: "Pileta",
  wifi: "Wi-Fi",
  aire: "Aire acondicionado",
  parrilla: "Parrilla",
  cochera: "Estacionamiento",
}

export type Listing = Markups & {
  name: string
  slug: string
  locality: string | null
  province: string | null
  photo: string | null
  price: string | null
  capacity: number | null
  amenities: string[]
  max_pets: number
}
export type Directory = { total: number; items: Listing[] }
export type Params = Record<string, string | string[] | undefined>
export function directoryFilters(params: Params) {
  const value = (key: string) => {
    const v = params[key]
    return typeof v === "string" ? v.trim().slice(0, 100) : ""
  }
  function positive(key: string) {
    const v = value(key)
    return /^\d{1,9}$/.test(v) && Number(v) > 0 ? Number(v) : undefined
  }
  return {
    nombre: value("nombre") || undefined,
    zona: value("zona") || undefined,
    personas: positive("personas"),
    precio: positive("precio"),
    mascotas: value("mascotas") === "1" ? "1" : undefined,
    servicios: Object.keys(services).filter((k) => value(k) === "1"),
    pagina: positive("pagina") ?? 1,
  }
}
export type Filters = ReturnType<typeof directoryFilters>

export function directoryLink(filters: Filters, page: number) {
  const params = new URLSearchParams()
  for (const key of ["nombre", "zona", "personas", "precio", "mascotas"] as const) {
    const value = filters[key]
    if (value) params.set(key, String(value))
  }
  for (const key of filters.servicios) params.set(key, "1")
  if (page > 1) params.set("pagina", String(page))
  return "/alojamientos" + (params.size ? "?" + params.toString() : "")
}
