import { it, expect, vi } from "vitest"
import { renderSVG } from "uqr"
import { checkoutQr } from "./checkout-qr"
vi.mock("server-only", () => ({}))
const reference = crypto.randomUUID()
it.each(["www", "sandbox"])(
  "codifica el enlace exacto de la preferencia %s sin otra solicitud",
  (host) => {
    const url = "https://" + host + ".mercadopago.com.ar/checkout/v1/redirect?pref_id=123-AbC"
    const qr = checkoutQr(url, reference)
    expect(qr.checkout).toBe(url)
    expect(qr.reference).toBe(reference)
    expect(decodeURIComponent(qr.image.split(",")[1])).toBe(
      renderSVG(url, { ecc: "M", border: 4 }),
    )
  },
)
it.each([
  "http://www.mercadopago.com.ar",
  "https://www.mercadopago.com.ar.example.org",
  "https://user@www.mercadopago.com.ar",
])("rechaza destinos inesperados (%#)", (base) => {
  expect(() => checkoutQr(base + "/checkout/v1/redirect?pref_id=123", reference)).toThrow()
})
