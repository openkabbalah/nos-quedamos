import "server-only"
import { renderSVG } from "uqr"

export function checkoutQr(checkout: string, reference: string) {
  const url = new URL(checkout)
  if (
    !["https://www.mercadopago.com.ar", "https://sandbox.mercadopago.com.ar"].includes(
      url.origin,
    ) ||
    url.username ||
    url.password ||
    url.hash ||
    !url.pathname.startsWith("/checkout/") ||
    !url.searchParams.get("pref_id") ||
    [...url.searchParams.keys()].some((key) => /token|secret/i.test(key)) ||
    !/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(reference)
  )
    throw new Error("Preferencia no disponible")
  const svg = renderSVG(checkout, { ecc: "M", border: 4 })
  return {
    checkout,
    reference,
    image: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg),
  }
}
