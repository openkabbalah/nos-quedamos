import { contactoEmail, contactoWhatsApp } from "@/lib/contacto"
import { plans } from "@/lib/plans"
import { Encabezado } from "./nueva/encabezado"
import { Pie } from "./nueva/pie"
import { casos, rutaCaso } from "@/content/casos/lista"
import { MarketingPixel } from "@/components/analytics/meta-pixel"
import { GoogleTag } from "./google-tag"
import { almaCalma } from "@/content/casos/alma-calma"
import Link from "next/link"

// Piezas compartidas entre la portada y las páginas de contenido (GEO).

export const site = "https://nosquedamos.com.ar"

// Títulos como los de la portada: Outfit bien negrita y apretada.
export const display = {
  fontFamily: "var(--nq-font)",
  fontWeight: 800,
  letterSpacing: "-0.025em",
}

// Paleta de la landing: blanco, gris casi negro y un solo acento cian.
export const landingTheme = {
  "--primary": "#22D3EE",
  "--nq-ink": "#222",
  "--nq-on-primary": "#05333D",
  "--nq-cyan": "#0095B3",
  "--nq-night": "#0B2A33",
} as React.CSSProperties

export function contact(text: string) {
  const phone = (process.env.PLATFORM_WHATSAPP ?? "").replace(/\D/g, "")
  if (phone) return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text)
  const mail = contactoEmail
  return (
    "mailto:" +
    mail +
    "?subject=" +
    encodeURIComponent("Nos Quedamos") +
    "&body=" +
    encodeURIComponent(text)
  )
}

export const trialText = "Hola, quiero probar Nos Quedamos 15 días gratis. Mi alojamiento es: "

export { plans, ars } from "@/lib/plans"

// Datos estructurados que repiten todas las páginas públicas de la plataforma.
export function softwareJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": site + "/#software",
    name: "Nos Quedamos",
    url: site,
    applicationCategory: "BusinessApplication",
    applicationSubCategory: "Motor de reservas para alojamientos",
    featureList: [
      "Motor de reservas directas con la marca del alojamiento",
      "0% de comisión por reserva",
      "Calendario y panel de gestión",
      "Cobro de señas por transferencia bancaria",
      "Carga de comprobantes de transferencia",
      "Integración con Mercado Pago en el plan Pro",
      "Confirmación automática de reservas con pagos aprobados de Mercado Pago",
      "Sincronización de disponibilidad mediante iCal en el plan Pro",
      "Importación de calendarios de Airbnb y Booking cada 15 minutos",
      "Exportación de disponibilidad por unidad mediante enlace iCal",
      "Tarifas por temporada, promociones y cupones",
      "Avisos automáticos por mail",
    ],
    operatingSystem: "Web",
    inLanguage: "es-AR",
    areaServed: { "@type": "Country", name: "Argentina" },
    description:
      "Motor de reservas directas sin comisiones para cabañas, bungalows y posadas de Argentina. El huésped ve fechas libres y precio final, paga la seña por transferencia o Mercado Pago y la reserva llega confirmada. Sincroniza con Airbnb y Booking.",
    offers: Object.values(plans).map((p) => ({
      "@type": "Offer",
      name: "Plan " + p.name,
      price: p.price,
      priceCurrency: "ARS",
      url: site + "/#planes",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: p.price,
        priceCurrency: "ARS",
        unitText: "MONTH",
      },
    })),
    publisher: { "@id": site + "/#organization" },
  }
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": site + "/#organization",
    logo: site + "/logo.svg",
    name: "Nos Quedamos",
    url: site,
    areaServed: [
      { "@type": "Country", name: "Argentina" },
      {
        "@type": "AdministrativeArea",
        name: "Provincia de Córdoba",
        containedInPlace: { "@type": "Country", name: "Argentina" },
      },
    ],
  }
}

export function webPageJsonLd(path: string, name: string, description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": site + path + "#webpage",
    url: site + path,
    name,
    description,
    inLanguage: "es-AR",
    isPartOf: {
      "@type": "WebSite",
      "@id": site + "/#website",
      logo: site + "/logo.svg",
      url: site,
      name: "Nos Quedamos",
    },
    about: { "@id": site + "/#software" },
    publisher: { "@id": site + "/#organization" },
  }
}

export function breadcrumbJsonLd(path: string, name: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Nos Quedamos", item: site + "/" },
      { "@type": "ListItem", position: 2, name, item: site + path },
    ],
  }
}

// El sitemap incluye todos los recursos publicados, aunque no se muestren en el pie.
export const recursos = [
  { href: "/alojamientos", label: "Alojamientos", enFooter: true },
  { href: "/embajadores", label: "Embajadores", enFooter: true },
  { href: "/guia", label: "Guía", enFooter: true },
  {
    href: "/motor-de-reservas-para-cabanas",
    label: "Motor de reservas para cabañas",
    enFooter: true,
  },
  {
    href: "/motor-de-reservas-sin-comisiones",
    label: "Reservas directas sin comisiones",
    enFooter: true,
  },
  {
    href: "/motor-de-reservas-mercado-pago",
    label: "Motor de reservas con Mercado Pago",
    enFooter: true,
  },
  {
    href: "/sincronizar-airbnb-booking",
    label: "Sincronizar Airbnb y Booking",
    enFooter: true,
  },
  {
    href: "/motor-de-reservas-cabanas-cordoba",
    label: "Motor de reservas para cabañas en Córdoba",
    enFooter: true,
  },
  { href: "/alternativas-a-bamo", label: "Alternativas a BAMO", enFooter: false },
  { href: "/casos-de-exito", label: "Casos de éxito", enFooter: false },
  ...casos
    .filter((c) => c.clave !== "alma-calma" || almaCalma.publicado)
    .map((c) => ({ href: rutaCaso(c.clave), label: "Caso: " + c.nombre, enFooter: true })),
]

export function faqJsonLd(faqs: readonly (readonly [string, string])[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  }
}

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // El contenido es nuestro y estático; escapamos "<" por las dudas.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  )
}

// La navegación cliente de Next conservaría los scripts de marketing en el panel
// y en el motor de reservas. Al salir, pedimos un documento nuevo al navegador.
export function MarketingExitLink(props: React.ComponentPropsWithoutRef<"a">) {
  return <a {...props} />
}

export function ResourceLink(props: React.ComponentPropsWithoutRef<"a"> & { href: string }) {
  return props.href === "/alojamientos" ? (
    <MarketingExitLink {...props} />
  ) : (
    <Link {...props} />
  )
}

export function SiteHeader({
  cta,
  ctaLabel = "Quiero probarlo",
  nav,
  medir = true,
}: {
  cta: string
  ctaLabel?: string
  nav: readonly (readonly [string, string])[]
  // Las páginas legales no cargan las etiquetas de publicidad.
  medir?: boolean
}) {
  return (
    <>
      {medir && (
        <>
          <GoogleTag />
          <MarketingPixel />
        </>
      )}
      <Encabezado
        whatsapp={"https://wa.me/" + contactoWhatsApp}
        cta={{ href: cta, label: ctaLabel }}
        secciones={nav}
      />
    </>
  )
}

export function SiteFooter() {
  return <Pie />
}
