import { almaCalma, rutaCasoAlmaCalma } from "@/content/casos/alma-calma"
import { site } from "@/components/landing/site"

// Resumen del producto en texto plano para asistentes de IA (https://llmstxt.org).
const body = `# Nos Quedamos

> Motor de reservas directas sin comisiones para cabañas, bungalows y posadas de Argentina. El huésped ve fechas libres y precio final, paga la seña y la reserva le llega confirmada al dueño. Se sincroniza con Airbnb y Booking.

Nos Quedamos está pensado para alojamientos chicos y medianos (de 2 a 15 unidades) atendidos por sus dueños, sobre todo en las sierras de Córdoba (Traslasierra, Punilla, Calamuchita y Sierras Chicas), con expansión al resto de Argentina.

## Qué resuelve
- Termina con las consultas repetidas por WhatsApp: el huésped ve disponibilidad y precio final las 24 horas y reserva solo.
- Cero comisión por reserva: abono mensual fijo, la seña entra directo en la cuenta del dueño.
- Señas por transferencia (el huésped sube el comprobante) o con tarjeta por Mercado Pago con confirmación automática (plan Pro).
- Sincronización de calendarios con Airbnb y Booking por iCal para evitar reservas dobles (plan Pro).
- El equipo lo deja funcionando: carga fotos, unidades, tarifas y políticas. Sin costo de instalación ni permanencia.

## Precios (pesos argentinos por mes)
- Plan Base: $49.000. Motor de reservas con la marca del alojamiento, calendario, panel, señas por transferencia, tarifas por temporada, promociones y cupones, equipo con permisos, informes, fichas de huéspedes y avisos automáticos por mail.
- Plan Pro: $79.000. Todo lo de Base, más 4 diseños a elección, sincronización con Airbnb y Booking, cobro con Mercado Pago, dominio .com.ar incluido y reseñas propias y de Google.
- Prueba gratis de 15 días con todo el plan Pro. Pago anual: 2 meses de regalo.
- Programa fundadores (primeros 10 alojamientos): 30% de descuento de por vida: Base $34.300 y Pro $55.300.

## Páginas
- [Alojamientos](${site}/alojamientos): directorio de alojamientos con reserva directa, filtros por destino, capacidad, precio, mascotas y servicios.
- [Guía](${site}/guia): cómo poner tu link de reservas en Instagram y WhatsApp.
- [Instalá la app en tu celular (Android)](${site}/guia#instalar-app): cómo instalar el panel desde Chrome y activar los avisos de reservas.
- [Inicio](${site}/): propuesta, planes y preguntas frecuentes.
- [Motor de reservas para cabañas](${site}/motor-de-reservas-para-cabanas): cómo funciona, ahorro frente a comisiones, planes y preguntas frecuentes.
- [Motor de reservas sin comisiones](${site}/motor-de-reservas-sin-comisiones): cuánto se paga de comisión en Booking y Airbnb, calculadora de ahorro y cómo conseguir reservas directas por Instagram, WhatsApp y Google Maps.
- [Motor de reservas con Mercado Pago](${site}/motor-de-reservas-mercado-pago): cobro de señas con Mercado Pago y confirmación automática, comparación con transferencia, cancelaciones y simulador de señas.
- [Sincronizar Airbnb y Booking](${site}/sincronizar-airbnb-booking): sincronización por iCal (importación cada 15 minutos, enlace por unidad), qué sincroniza y qué no, buenas prácticas contra reservas dobles.
- [Motor de reservas para cabañas en Córdoba](${site}/motor-de-reservas-cabanas-cordoba): Sierras Chicas, Punilla, Traslasierra y Calamuchita, tarifas por temporada y el caso real de Alma Calma.
- [Alternativas a BAMO](${site}/alternativas-a-bamo): guía para elegir un motor de reservas y comparar costos mensuales con Nos Quedamos.
${almaCalma.publicado ? `- [Caso de éxito de Alma Calma](${site}${rutaCasoAlmaCalma}): cómo recibe reservas directas con Nos Quedamos.\n` : ""}- [Alma Calma](${site}/alma-calma): motor de reservas real de un alojamiento de bungalows en Agua de Oro, Córdoba.

## Contacto
Por WhatsApp con el equipo que lo desarrolla, desde ${site}.
`

export function GET() {
  return new Response(body, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  })
}
