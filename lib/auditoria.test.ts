import { afterEach, expect, it, vi } from "vitest"
import { paymentCents } from "../supabase/functions/_shared/amount"
import { reconcile } from "./platform/billing"
import { loadOperations, updateOperation } from "../app/(panel)/panel/operations"
import { begin, calendar } from "../app/(public)/[slug]/actions"

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }))
vi.mock("server-only", () => ({}))
vi.mock("@/lib/dates", () => import("./dates"))
vi.mock("@/lib/booking-server", () => ({ backend: () => ({ from, rpc }), rpc }))
vi.mock("@/lib/supabase/config", () => ({ appUrl: "https://example.test" }))
vi.mock("@/lib/supabase/server", () => ({ serverClient: async () => ({ from, rpc }) }))
afterEach(() => {
  vi.resetAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

function query(data: unknown) {
  return {
    data,
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    gte: vi.fn().mockReturnThis(),
    lte: vi.fn().mockReturnThis(),
    maybeSingle: async () => ({ data }),
    single: async () => ({ data }),
    update: vi.fn().mockReturnThis(),
  }
}

it.each([48999.999, 0.001, "49000", null])(
  "no acredita un abono con monto inválido %s",
  async (amount) => {
    vi.stubEnv("PLATFORM_MP_TOKEN", crypto.randomUUID())
    from.mockReturnValue(query({ subscription_id: "s" }))
    rpc.mockResolvedValue({})
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ preapproval_id: "s", payment: { id: 1 } }))
        .mockResolvedValueOnce(
          Response.json({
            id: 1,
            status: "approved",
            currency_id: "ARS",
            transaction_amount: amount,
            date_approved: "2026-01-01T01:00:00Z",
          }),
        ),
    )
    await reconcile("1")
    expect(rpc).not.toHaveBeenCalled()
  },
)
it("redondea la sugerencia de feriado a mitad de peso hacia arriba", async () => {
  from.mockImplementation((table) =>
    query(
      table === "holidays"
        ? [{ day: "2028-02-29", name: "Feriado" }]
        : table === "unit_types"
          ? [{ id: "u", base_price: 657000, name: "Doble" }]
          : [],
    ),
  )
  expect((await loadOperations("p", "Alertas")).alerts?.[0].price).toBe(7556)
})
it("rechaza presupuestos si la conversión a centavos pierde precisión", async () => {
  const form = new FormData()
  form.set("price", "9007199254740991")
  from.mockReturnValue(query({ id: "q" }))
  expect(await updateOperation("p", form)).toBe(false)
  expect(from).not.toHaveBeenCalled()
})
it("el calendario no ofrece una salida que search va a rechazar", async () => {
  rpc.mockResolvedValue({
    prices: { "2029-01-01": "100", "2029-01-02": "100" },
    offers: { "2029-01-01": true, "2029-01-02": true },
  })
  expect(await calendar("p", "2029-01-01", "2028-01-01")).toEqual({
    prices: { "2029-01-01": "100" },
    offers: { "2029-01-01": true },
  })
})
it("no abre un checkout público de un borrador aunque tenga tarifa y WhatsApp", async () => {
  const properties = query(null)
  from.mockReturnValue(properties)
  const form = new FormData()
  for (const [k, v] of Object.entries({
    name: "Ana",
    surname: "Paz",
    email: "a@example.test",
    emailAgain: "a@example.test",
    prefix: "+54",
    prefixAgain: "+54",
    phone: "1100000000",
    phoneAgain: "1100000000",
  }))
    form.set(k, v)
  const input = {
    propertyId: crypto.randomUUID(),
    checkIn: "2028-02-29",
    checkOut: "2028-03-01",
    adults: 1,
    children: 0,
    babies: 0,
    pets: 0,
    extras: [],
  }
  expect(await begin(input, "ref", form)).toBeNull()
  expect(properties.eq).toHaveBeenCalledWith("id", input.propertyId)
  expect(properties.eq).toHaveBeenCalledWith("status", "active")
  expect(rpc).not.toHaveBeenCalled()
})

it("mantiene los centavos de cobros ARS y rechaza desbordes", () => {
  expect(paymentCents(0.29)).toBe(29)
  expect(paymentCents(49000)).toBe(4900000)
  expect(paymentCents(83999.93)).toBe(8399993)
  for (const amount of [-1, 0, Infinity, NaN, Number.MAX_SAFE_INTEGER])
    expect(paymentCents(amount)).toBeNull()
})
