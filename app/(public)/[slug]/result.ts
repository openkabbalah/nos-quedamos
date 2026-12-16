"use server"
import { headers } from "next/headers"
import { rpc } from "@/lib/booking-server"

export type Result = {
  status: "confirmed" | "pending" | "rejected" | "cancelled" | "refund"
  name: string
  code: string
  start: string
  end: string
  unit: string | null
  paid: string
  balance: string
}

// Límite por IP y proceso. Cada consulta normal necesita como máximo 11 lecturas.
const requests = new Map<string, number>()
let reset = 0
export async function paymentResult(slug: string, reference: string) {
  if (
    typeof reference !== "string" ||
    !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(reference) ||
    typeof slug !== "string" ||
    slug.length > 120
  )
    return null
  const ip = (await headers()).get("cf-connecting-ip") || "local"
  if (Date.now() >= reset) {
    requests.clear()
    reset = Date.now() + 60000
  }
  const count = requests.get(ip) ?? 0
  if (count >= 60 || (!count && requests.size >= 10000)) return null
  requests.set(ip, count + 1)
  return rpc<Result | null>("mp_result", {
    external_reference: reference,
    p_slug: slug,
  }).catch(() => null)
}
