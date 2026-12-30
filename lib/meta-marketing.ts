export const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "3045700652444342"

// Lista cerrada: un slug de huésped podría empezar con "motor-de-reservas-".
export const marketingPaths = new Set([
  "/",
  "/motor-de-reservas-para-cabanas",
  "/motor-de-reservas-sin-comisiones",
  "/motor-de-reservas-mercado-pago",
  "/motor-de-reservas-cabanas-cordoba",
  "/alternativas-a-bamo",
  "/sincronizar-airbnb-booking",
  "/casos-de-exito",
  "/casos-de-exito/alma-calma",
  "/casos-de-exito/cabanas-mi-sueno",
  "/casos-de-exito/complejo-munay",
  "/casos-de-exito/aloja-hostal",
  "/guia",
  "/registro",
  "/embajadores",
  "/ofertas/publicar",
])

export function clickCookie(url: URL) {
  const click = url.searchParams.get("fbclid")
  if (click && /^[A-Za-z0-9._~-]{1,500}$/.test(click)) return `fb.1.${Date.now()}.${click}`
}
