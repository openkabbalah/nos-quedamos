import {
  type Detail,
  dateLabel,
  money,
  offset,
  shift,
  paymentLabel,
  paymentState,
  when,
} from "./panel"

type Lines = Pick<
  Detail,
  "start" | "end" | "units" | "extras" | "total" | "discount" | "balance" | "paid" | "payments"
>
export function bookingLines(b: Lines) {
  return {
    nights: offset(b.start, b.end),
    units: b.units.map((u) => u.name).join(" · "),
    nightly: b.units.flatMap((u) =>
      u.prices.map((price, i) => [u.name, dateLabel(shift(b.start, i)), money(price)]),
    ),
    extras: b.extras.map((e) => [e.quantity + " × " + e.name, money(e.price)]),
    amounts: [
      ["Total de la estadía", money(b.total)],
      ["Descuentos", money(b.discount)],
      ["Pagos acreditados", money(b.paid)],
    ],
    balance: money(b.balance),
    payments: b.payments.map((p) => [
      paymentLabel(p.method),
      when(p.date),
      paymentState(p.status),
      money(p.amount),
    ]),
  }
}
