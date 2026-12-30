import type { QuoteOption, QuoteRequest } from "./pricing"
export type StayRequest = Omit<QuoteRequest, "guestId">
export type Option = QuoteOption<string> & {
  ref: string
  savings?: { before: string; amount: string; percent: number } | null
  comparison?: { total: string; amount: string } | null
}
export type Property = {
  slug: string
  id: string
  name: string
  lat?: number | null
  lng?: number | null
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
  groups?: boolean
  waitlist?: boolean
  gifts?: boolean
  acceptsCard?: boolean
  whatsapp: string
  gallery: string[]
  video: string
  logo: string
  color: string
  background?: string | null
  earliest: string
  offers?: {
    name: string
    kind: "long_stay" | "early" | "last_minute" | "weekdays" | "dates"
    conditions: {
      min_nights?: number
      min_days?: number
      max_days?: number
      days?: number[]
      from?: string
      to?: string
    }
    percent: number | null
    amount: string | null
  }[]
  promo: string
  pro?: boolean
  googlePlace?: string | null
  google?: GoogleReviews | null
  reviews?: {
    average: number | null
    count: number
    items: {
      id: string
      author: string
      rating: number
      body: string | null
      reply: string | null
      stay: string
    }[]
  } | null
  template?: Template
  askGuestData?: boolean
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
export type GoogleReviews = {
  rating: number | null
  count: number
  url: string
  items: {
    rating: number
    text: string
    when: string
    author: string
    authorUrl: string | null
    photo: string | null
  }[]
}
export const templates = {
  clasica: ["Clásica", "Buscador al costado y galería grande. Incluida en todos los planes."],
  galeria: [
    "Galería",
    "Mosaico de fotos y tarjeta de reserva fija, al estilo de las grandes plataformas.",
  ],
  explorar: ["Explorar", "Foto de portada, buscador en píldora y unidades en tarjetas."],
  compacta: [
    "Compacta",
    "Una columna con barra de reserva fija. Ideal si la mayoría entra del celular.",
  ],
} as const
export type Template = keyof typeof templates
export function isTemplate(v: unknown): v is Template {
  return typeof v === "string" && v in templates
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

export function bookingOptions(p: Pick<Property, "extras" | "groups" | "gifts" | "waitlist">) {
  return {
    slot: p.extras.some((e) => e.slots.some((s) => s.free > 0)),
    gift: !!p.gifts,
    group: !!p.groups,
    wait: !!p.waitlist,
  }
}
