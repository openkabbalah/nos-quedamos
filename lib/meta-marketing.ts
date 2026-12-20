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
  "/casos-de-exito/alma-calma",
  "/guia",
  "/registro",
  "/embajadores",
])
