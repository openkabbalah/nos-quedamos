export type Offer = {
  id: string
  name: string
  locality: string
  whatsapp: string
  guests: number | null
  photo: string | null
  channel: "web" | "whatsapp"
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
export type PublicOffer = {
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
