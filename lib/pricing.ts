import type { AvailabilityRequest } from "./availability"
export type QuoteRequest = AvailabilityRequest & {
  coupon?: string
  extras: ReadonlyArray<{ id: string; quantity: number }>
}
export type QuoteTotals = { total: bigint; deposit: bigint; balance: bigint }
