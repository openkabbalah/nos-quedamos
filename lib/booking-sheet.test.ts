import { it, expect } from "vitest"
import { bookingLines } from "./booking-sheet"
const stay = {
  start: "2026-12-01",
  end: "2026-12-02",
  total: "25050",
  discount: "150",
  balance: "0",
  paid: "25050",
  extras: [],
  payments: [],
  units: [
    { id: "1", name: "B1", prices: ["15600"] },
    { id: "2", name: "B2", prices: ["9600"] },
  ],
}
it("mantiene los importes de la reserva con dos unidades, sin extras y saldada", () => {
  const d = bookingLines(stay)
  expect(d.extras).toEqual([])
  expect(d.units).toBe("B1 · B2")
  expect(d.nightly.map((r) => r[2])).toEqual(["$ 156", "$ 96"])
  expect(d.amounts[0][1]).toBe("$ 250,50")
  expect(d.balance).toBe("$ 0")
})
it("informa el pago pendiente sin descontarlo del saldo", () => {
  const d = bookingLines({
    ...stay,
    balance: "25050",
    paid: "0",
    payments: [
      {
        id: "p",
        method: "transfer",
        date: "2026-12-01T12:00:00Z",
        status: "pending",
        amount: "10000",
      },
    ],
  })
  expect(d.payments[0]).toEqual(["Transferencia", expect.any(String), "Pendiente", "$ 100"])
  expect(d.balance).toBe("$ 250,50")
  expect(d.amounts[2][1]).toBe("$ 0")
})
