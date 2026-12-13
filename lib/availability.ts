export type Stay = { checkIn: string; checkOut: string }
export type AvailabilityRequest = Stay & {
  propertyId: string
  adults: number
  children: number
  babies: number
  pets: number
}
