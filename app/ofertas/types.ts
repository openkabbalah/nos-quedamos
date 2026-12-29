export type Offer = {
  id: string
  name: string
  locality: string
  whatsapp: string
  guests: number | null
  photo: string | null
  channel: "web" | "whatsapp"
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
