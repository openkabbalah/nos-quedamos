import "server-only"
import { backend } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
async function mp(path: string, body?: object) {
  const token = process.env.PLATFORM_MP_TOKEN
  if (!token) throw Error("Falta configurar Mercado Pago")
  const response = await fetch("https://api.mercadopago.com/" + path, {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) throw Error("Mercado Pago no respondió")
  return response.json()
}
export async function subscribe(p: string) {
  const db = backend().from("organizations")
  const { data: o } = await db.select("*").eq("property_id", p).single()
  if (!o?.monthly || !o.billing_email || o.subscription_id) throw Error("Abono inválido")
  const { data: net, error: feeError } = await backend().rpc("subscription_fee", { p })
  if (feeError || !Number.isSafeInteger(net) || net <= 0)
    throw Error("El abono debe tener un importe positivo para suscribirlo.")
  const sub = await mp("preapproval", {
    reason: "Nos Quedamos · " + o.name,
    external_reference: o.id,
    payer_email: o.billing_email,
    back_url: appUrl + "/panel",
    status: "pending",
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      currency_id: "ARS",
      transaction_amount: net / 100,
      ...(Date.parse(o.expires_at) > Date.now()
        ? { start_date: new Date(o.expires_at).toISOString() }
        : {}),
    },
  })
  if (!sub.id || !sub.init_point) throw Error("Falta enlace")
  const { error } = await backend()
    .from("organizations")
    .update({ subscription_id: sub.id, checkout_url: sub.init_point, synced_fee: net })
    .eq("id", o.id)
    .is("subscription_id", null)
    .select("id")
    .single()
  if (error) throw Error("Error de asociación")
}
export async function reconcile(id: string) {
  const invoice = await mp("authorized_payments/" + id)
  if (
    !invoice.preapproval_id ||
    !invoice.payment?.id ||
    !/^\d+$/.test(String(invoice.payment.id))
  )
    return
  const { data: o, error } = await backend()
    .from("organizations")
    .select("*")
    .eq("subscription_id", invoice.preapproval_id)
    .maybeSingle()
  if (error) throw error
  if (!o) return
  const payment = await mp("v1/payments/" + invoice.payment.id)
  if (
    payment.status !== "approved" ||
    payment.currency_id !== "ARS" ||
    !Number.isSafeInteger(Math.round(payment.transaction_amount * 100)) ||
    payment.transaction_amount <= 0 ||
    String(payment.id) !== String(invoice.payment.id)
  )
    return
  const { error: failure } = await backend().rpc("confirm_subscription", {
    amount: Math.round(payment.transaction_amount * 100),
    subscription: o.subscription_id,
    receipt: String(payment.id),
    approved: payment.date_approved,
  })
  if (failure) throw failure
}
