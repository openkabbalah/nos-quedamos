export type Offer = {
  id: string
  name: string
  locality: string
  whatsapp: string
  guests: number | null
  photo: string | null
  channel: "web" | "whatsapp"
  details?: OfferDetails
  per_person?: boolean
  terms?: string | null
  dates: {
    id: string
    from: string
    to: string
    normal: number
    price: number
    approved: boolean
    clicks: number
  }[]
}
export type OfferDetails = {
  kind?: string
  amenities?: string[]
  photos?: string[]
  minNights?: number
  checkin?: string
  checkout?: string
  deposit?: string
  cancel?: string
  about?: string
  maps?: string
  instagram?: string
}
export type PublicOffer = {
  offer: string
  details?: OfferDetails
  perPerson?: boolean
  terms?: string | null
  id: string
  name: string
  locality: string
  guests: number | null
  photo: string | null
  from: string
  to: string
  normal: number
  price: number
}
