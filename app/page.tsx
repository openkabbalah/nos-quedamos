import { casoDeReservas, rutaCaso } from "@/content/casos/lista"
import { ReferralBanner } from "@/components/referrals/public"
import type { Metadata } from "next"
import "@fontsource-variable/outfit/index.css"
import "@fontsource/bebas-neue/index.css"
import { backend } from "@/lib/booking-server"
import { contactoWhatsApp } from "@/lib/contacto"
import { GoogleTag } from "@/components/landing/google-tag"
import { MarketingPixel } from "@/components/analytics/meta-pixel"
import { Landing } from "@/components/landing/nueva/landing"
import {
  JsonLd,
  contact,
  faqJsonLd,
  organizationJsonLd,
  webPageJsonLd,
  site,
  softwareJsonLd,
} from "@/components/landing/site"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  other: { "facebook-domain-verification": "wc7orqhpi8svhuvc4dgfxn3ocqacux" },
  title: "Nos Quedamos | Motor de reservas sin comisiones en Argentina",
  description:
    "Tu propio motor de reservas: el huésped ve fechas libres y precio final, paga la seña y la reserva te llega confirmada. Sin comisión por reserva, con Mercado Pago y sincronizado con Airbnb y Booking. Desde $49.000 por mes. 15 días gratis.",
  robots: { index: true, follow: true },
  metadataBase: new URL(site),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Nos Quedamos · Menos esfuerzo, más reservas confirmadas",
    description:
      "Motor de reservas sin comisiones para cabañas y alojamientos. 15 días gratis.",
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "website",
    url: site,
  },
}

async function foundersLeft() {
  try {
    const { count } = await backend()
      .from("organizations")
      .select("id", { count: "exact", head: true })
      .not("founder_number", "is", null)
    return count == null ? null : Math.max(0, 30 - count)
  } catch {
    return null
  }
}

// Alojamientos publicados. Las demos y los borradores no aparecen.
async function logosPublicados() {
  try {
    const { data } = await backend()
      .from("properties")
      .select("name, slug, logo_url")
      .eq("status", "active")
      .order("created_at")
    return (data ?? []).map((p) => {
      const caso = casoDeReservas(String(p.slug))
      return {
        // Con página de caso va ahí; si no, a su motor de reservas.
        href: caso ? rutaCaso(caso.clave) : "/" + p.slug,
        // "Alma Calma | Alojamiento & Bienestar" se muestra como "Alma Calma".
        nombre: String(p.name).split("|")[0].trim(),
        logo: (p.logo_url as string | null) || null,
      }
    })
  } catch {
    return []
  }
}

const faqs = [
  [
    "¿Tengo que dejar Airbnb o Booking?",
    "No. Con el plan Pro sincronizamos los calendarios para que una reserva en cualquier lado bloquee las fechas en todos. La idea es que cada vez más reservas te lleguen directo.",
  ],
  [
    "¿Cobran comisión por reserva?",
    "No. Pagás el abono mensual y nada más. La seña la cobrás vos, directo en tu cuenta.",
  ],
  [
    "¿Hay permanencia o costo de instalación?",
    "No. Es mes a mes, sin costo de instalación. Si no te sirve, lo das de baja. Si pagás el año por adelantado, te regalamos 2 meses.",
  ],
  [
    "¿Qué pasa después de los 15 días gratis?",
    "Durante la prueba usás todo el plan Pro. Al terminar elegís Base o Pro. Si sos de los primeros 30, tenés 30% de descuento de por vida.",
  ],
  [
    "¿Necesito tener página web?",
    "No. Tu motor de reservas ya funciona como tu web. Con Pro te incluimos un dominio .com.ar (tunombre.com.ar) configurado. Si querés una web a medida con diseño propio, como almacalma.com.ar, tenés 20% de descuento.",
  ],
] as const

export default async function Portada() {
  const [left, logos] = await Promise.all([foundersLeft(), logosPublicados()])
  return (
    <>
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webPageJsonLd("/", metadata.title as string, metadata.description!)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <GoogleTag />
      <MarketingPixel />
      <Landing
        logos={logos}
        left={left}
        founderLink={contact(
          "Hola, quiero ser uno de los 30 fundadores de Nos Quedamos. Mi alojamiento es: ",
        )}
        planLinks={{
          Base: contact("Hola, quiero probar el plan Base de Nos Quedamos."),
          Pro: contact("Hola, quiero probar el plan Pro de Nos Quedamos."),
        }}
        whatsapp={"https://wa.me/" + contactoWhatsApp}
        banner={<ReferralBanner />}
      />
    </>
  )
}
