import { expect, it } from "vitest"
import { onlineOrder, orderResult } from "../supabase/functions/payments/orders"

const transaction = {
  id: "PAY123",
  amount: "125.09",
  status: "processed",
  status_detail: "accredited",
}
const order = {
  id: "ORD123",
  type: "online",
  currency: "ARS",
  live_mode: false,
  user_id: "42",
  external_reference: "ref",
  created_date: "2026-12-31T12:00:00Z",
  total_amount: "125.09",
  status: "processed",
  transactions: { payments: [transaction] },
}
const read = (o: Parameters<typeof orderResult>[0]) => orderResult(o, "ORD123", "42", false)

it("conserva centavos, referencia y límite del bloqueo", () => {
  const create = (end: number) =>
    onlineOrder(
      "ref",
      12509,
      new Date(end).toISOString(),
      "Seña",
      "https://example.test/hook",
      "https://example.test/demo",
    )
  expect(create(Date.now() + 900000)).toMatchObject({
    total_amount: "125.09",
    expiration_time: /^PT(899|900)S$/,
    config: {
      online: {
        success_url: "https://example.test/demo?external_reference=ref&status=approved",
      },
    },
  })
  expect(() => create(Date.now() - 1000)).toThrow()
})
it("rechaza otra cuenta, modo, moneda, monto o varios cobros", () => {
  for (const fields of [
    { user_id: "43" },
    { live_mode: true },
    { currency: "USD" },
    { total_amount: "125.099" },
    { total_amount: "125.08" },
    { transactions: { payments: [transaction, transaction] } },
  ])
    expect(read({ ...order, ...fields })).toBeNull()
})
it("reconoce ajustes por transacción y descarta devoluciones pendientes", () => {
  const refund = (amount: string, status = "processed") =>
    read({
      ...order,
      transactions: {
        ...order.transactions,
        refunds: [{ transaction_id: "PAY123", amount, status }],
      },
    })?.status
  expect(refund("125.09")).toBe("refunded")
  expect(refund("0.01")).toBe("partially_refunded")
  expect(refund("0.01", "pending")).toBe("approved")
  expect(
    read({
      ...order,
      transactions: {
        ...order.transactions,
        chargebacks: [{ transaction_id: "PAY123", status: "opened" }],
      },
    })?.status,
  ).toBe("charged_back")
})
