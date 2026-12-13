import type { QuoteOption, QuoteRequest } from "./pricing"
export type StayRequest = Omit<QuoteRequest, "guestId">
export type Option = QuoteOption<string> & { ref: string }
export type Property = {
  slug: string
  id: string
  name: string
  location: string
  description: string
  arrival: string
  departure: string
  late: string
  breakfast: string
  pets: string
  maxPets: number
  policies: string
  privacy: string
  notes: string
  percent: number
  whatsapp: string
  gallery: string[]
  video: string
  logo: string
  color: string
  earliest: string
  promo: string
  types: {
    name?: string
    capacity?: number
    price?: string
    amenities?: string[]
    id: string
    photos: string[] | null
    description: string
    beds: string
  }[]
  extras: {
    id: string
    name: string
    price: string
    kind: "stay" | "night" | "person" | "slot"
    capacity: number | null
    slots: { id: string; date: string; free: number }[]
  }[]
}
export type Hold = {
  mercadoPago: boolean
  token: string
  expiresAt: string
  code: string
  alias: string | null
  cbu: string | null
}
export function shortDate(value: string) {
  return new Date(value + "T12:00:00Z").toLocaleDateString("es-AR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
}
