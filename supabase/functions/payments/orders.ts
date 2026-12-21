import { paymentCents } from "../_shared/amount.ts"

export const orderId = /^ORD[A-Z0-9]{1,80}$/i

export function onlineOrder(
  reference: string,
  cents: number,
  expires: string,
  title: string,
  callback: string,
  back: string,
) {
  const ttl = Math.floor((Date.parse(expires) - Date.now()) / 1000)
  if (!Number.isSafeInteger(ttl) || ttl <= 0) throw new Error("Reserva vencida")
  const total = BigInt(cents) / 100n + "." + String(cents % 100).padStart(2, "0")
  const result = back + "?external_reference=" + encodeURIComponent(reference) + "&status="
  return {
    type: "online",
    external_reference: reference,
    total_amount: total,
    currency: "ARS",
    expiration_time: "PT" + ttl + "S",
    items: [{ title, quantity: 1, unit_price: total }],
    config: {
      online: {
        callback_url: callback,
        success_url: result + "approved",
        failure_url: result + "failure",
        pending_url: result + "pending",
      },
    },
  }
}

type Transaction = {
  id: string
  status: string
  status_detail?: string
  amount: string
  refunded_amount?: string
}
type Order = {
  id: string
  type: string
  user_id: string
  currency: string
  live_mode?: boolean
  external_reference: string
  created_date: string
  total_amount: string
  status: string
  status_detail?: string
  transactions?: {
    payments?: Transaction[]
    chargebacks?: { transaction_id: string; status: string }[]
    refunds?: { transaction_id: string; status: string; amount: string }[]
  }
}

function cents(value: string) {
  if (typeof value !== "string" || !/^\d{1,14}(\.\d{1,2})?$/.test(value)) return null
  const [whole, part = ""] = value.split(".")
  const n = BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"))
  return n <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(n) : null
}

// Solo una transacción por seña. Los intentos fallidos anteriores no se acreditan.
export function orderResult(order: Order, id: string, collector: string, live: boolean) {
  const amount = cents(order.total_amount)
  if (
    !amount ||
    order.id !== id ||
    order.type !== "online" ||
    String(order.user_id) !== collector ||
    order.currency !== "ARS" ||
    (order.live_mode !== undefined && order.live_mode !== live) ||
    !order.external_reference
  )
    return null
  const base = { reference: order.external_reference, amount, created: order.created_date }
  const payments = order.transactions?.payments ?? []
  const settled = payments.filter((p) =>
    ["processed", "approved", "refunded", "partially_refunded", "charged_back"].includes(
      p.status,
    ),
  )
  if (!settled.length) {
    const rejected = ["failed", "rejected", "cancelled", "canceled"].includes(order.status)
    return { ...base, status: rejected ? "rejected" : "pending", payment: "" }
  }
  const p = settled[0]
  if (settled.length !== 1 || !p.id || cents(p.amount) !== amount) return null
  const states = [order.status, order.status_detail, p.status, p.status_detail]
  const refunded = cents(p.refunded_amount ?? "0")
  if (refunded === null || refunded > amount) return null
  let sum = 0
  for (const r of order.transactions?.refunds ?? []) {
    if (r.transaction_id !== p.id || !["processed", "approved"].includes(r.status)) continue
    const value = cents(r.amount)
    if (!value) return null
    sum += value
  }
  if (sum > amount) return null
  const returned = Math.max(sum, refunded)
  const dispute = order.transactions?.chargebacks?.some(
    (c) => c.transaction_id === p.id && ["opened", "charged_back"].includes(c.status),
  )
  const status =
    dispute || states.includes("charged_back")
      ? "charged_back"
      : states.includes("refunded") || returned === amount
        ? "refunded"
        : states.includes("partially_refunded") || returned > 0
          ? "partially_refunded"
          : order.status === "processed" &&
              (!p.status_detail || p.status_detail === "accredited")
            ? "approved"
            : "pending"
  return { ...base, status, payment: p.id }
}

export function legacyResult(
  payment: {
    id: number | string
    collector_id: number | string
    currency_id: string
    live_mode: boolean
    transaction_amount: number
    transaction_amount_refunded: number
    external_reference: string
    date_created: string
    status: string
    status_detail: string
  },
  id: string,
  collector: string,
  live: boolean,
) {
  if (
    !["approved", "rejected", "cancelled", "charged_back", "refunded"].includes(payment.status)
  )
    return { status: "pending", payment: id, amount: 0, reference: "", created: "" }
  const amount = paymentCents(payment.transaction_amount)
  if (
    String(payment.id) !== id ||
    String(payment.collector_id) !== collector ||
    payment.currency_id !== "ARS" ||
    payment.live_mode !== live ||
    amount === null ||
    !payment.external_reference
  )
    return null
  const status =
    payment.status === "approved" &&
    (payment.status_detail === "partially_refunded" ||
      paymentCents(payment.transaction_amount_refunded) !== null)
      ? "partially_refunded"
      : payment.status
  return {
    amount,
    status,
    reference: payment.external_reference,
    created: payment.date_created,
    payment: id,
  }
}
