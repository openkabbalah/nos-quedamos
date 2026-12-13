import "server-only"
import { createClient } from "@supabase/supabase-js"
import type { AvailabilityRequest } from "./availability"
import { nights } from "./dates"
import { supabaseUrl } from "./supabase/config"

export type QuoteRequest = AvailabilityRequest & {
  coupon?: string
  /** Solo para un huésped identificado por el servidor. */
  guestId?: string
  extras: ReadonlyArray<{ id: string; quantity: number; slotId?: string }>
}
export type QuoteTotals<T = bigint> = { total: T; deposit: T; balance: T }
export type QuoteOption<T = bigint> = QuoteTotals<T> & {
  units: {
    typeId: string
    name: string
    quantity: number
    available: number
    capacity: number
    surchargePerNight: T
    nightly: { date: string; price: T; source: "day" | "season" | "weekend" | "base" }[]
  }[]
  lodging: T
  petFee: T
  extrasTotal: T
  promotion: { id: string; name: string; discount: T } | null
  coupon: { code: string; discount: T } | null
  couponStatus: "none" | "ineligible" | "applied" | "not_better"
}

function cents(option: QuoteOption<string>): QuoteOption {
  return {
    ...option,
    units: option.units.map((unit) => ({
      ...unit,
      surchargePerNight: BigInt(unit.surchargePerNight),
      nightly: unit.nightly.map((night) => ({ ...night, price: BigInt(night.price) })),
    })),
    lodging: BigInt(option.lodging),
    petFee: BigInt(option.petFee),
    extrasTotal: BigInt(option.extrasTotal),
    promotion: option.promotion && {
      ...option.promotion,
      discount: BigInt(option.promotion.discount),
    },
    coupon: option.coupon && { ...option.coupon, discount: BigInt(option.coupon.discount) },
    total: BigInt(option.total),
    deposit: BigInt(option.deposit),
    balance: BigInt(option.balance),
  }
}

/** Cotiza sin reservar stock ni consumir el cupón. Solo se envían IDs y cantidades. */
export async function quote(input: QuoteRequest): Promise<QuoteOption[]> {
  nights(input.checkIn, input.checkOut)
  if (
    ![input.adults, input.children, input.babies, input.pets].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    input.adults < 1 ||
    input.extras.some((e) => !Number.isSafeInteger(e.quantity) || e.quantity < 1)
  ) {
    throw new RangeError("Cantidad de huéspedes, mascotas o extras inválida")
  }
  const key = process.env.SUPABASE_SECRET_KEY
  if (!supabaseUrl || !key) throw new Error("Falta configurar Supabase en el servidor")
  const db = createClient(supabaseUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await db.rpc("quote", {
    p_property: input.propertyId,
    p_check_in: input.checkIn,
    p_check_out: input.checkOut,
    p_adults: input.adults,
    p_children: input.children,
    p_babies: input.babies,
    p_pets: input.pets,
    p_extras: input.extras.map(({ id, quantity, slotId }) => ({ id, quantity, slotId })),
    p_coupon: input.coupon ?? null,
    p_guest_id: input.guestId ?? null,
  })
  if (error) throw error
  return (data as QuoteOption<string>[]).map(cents)
}
