import { contactoWhatsApp } from "@/lib/contacto"
import { ReferralBanner, RequestForm } from "@/components/referrals/public"
import type { Metadata } from "next"
import {
  ArrowRight,
  ArrowUpRight,
  Camera,
  Compass,
  Landmark,
  Link2,
  MessagesSquare,
  Plus,
  Smartphone,
  Wallet,
  BriefcaseBusiness,
} from "lucide-react"
import {
  ResourceLink,
  SiteHeader,
  SiteFooter,
  JsonLd,
  faqJsonLd,
  organizationJsonLd,
  breadcrumbJsonLd,
  webPageJsonLd,
  site,
  landingTheme,
  display,
  plans,
  ars,
} from "@/components/landing/site"
import { h2, body } from "@/components/landing/content"
import { Button } from "@/components/ui/button"
import { rpc } from "@/lib/booking-server"
import { Calculator } from "./calculator"
import { Illustration } from "./illustration"

const path = "/embajadores"
const title = "Programa de embajadores | Nos Quedamos"
const description =
  "Recomendá Nos Quedamos a alojamientos de Argentina y conocé las condiciones de la comisión sobre abonos pagados. Calculá tu comisión y sumate por WhatsApp."
const whatsapp =
  "https://wa.me/" +
  contactoWhatsApp +
  "?text=" +
  encodeURIComponent("Hola, quiero ser embajador de Nos Quedamos")
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title,
    description,
    url: site + path,
    siteName: "Nos Quedamos",
    type: "website",
    locale: "es_AR",
  },
}

function content(rate: string) {
  const steps = [
    [
      Link2,
      "Recibís tu código",
      "Escribinos por WhatsApp. Te damos un código y un link propios para compartir.",
    ],
    [
      MessagesSquare,
      "Hacés la presentación",
      "Mostrale el motor de reservas a un alojamiento que conozcas. Compartí tu link y contale que recibís una comisión.",
    ],
    [
      Wallet,
      "Cobrás con cada pago",
      `Desde el primer abono se calcula ${rate} sobre lo que pague ese alojamiento mientras siga activo.`,
    ],
  ] as const
  const terms = [
    [
      "Comisión",
      `Se aplica ${rate} al importe efectivamente pagado, después de los descuentos.`,
    ],
    ["Plazo", "Mientras el alojamiento que recomendaste siga activo."],
    ["Cuándo cobrás", "Desde que paga su primer abono y cada vez que vuelve a pagar."],
    ["Seguimiento", "Identificamos tus recomendaciones por tu código y tu link personal."],
    [
      "Tu panel",
      "En tu panel podés ver los alojamientos que recomendaste, tus comisiones y los pagos pendientes.",
    ],
    ["Transparencia", "Cuando recomiendes Nos Quedamos, indicá que recibís una comisión."],
  ]
  const profiles = [
    [Compass, "Viajeros", "Conocés muchos lugares y tenés contacto con quienes te hospedan."],
    [
      Smartphone,
      "Community managers",
      "Manejás las redes de alojamientos y querés que las consultas terminen en reservas directas.",
    ],
    [
      Camera,
      "Fotógrafos de alojamientos",
      "Cuando entregás las fotos, podés mostrar cómo usarlas para recibir reservas.",
    ],
    [
      BriefcaseBusiness,
      "Consultores de turismo",
      "Asesorás a dueños que quieren organizar sus reservas y cobrar señas online.",
    ],
    [
      Landmark,
      "Cámaras y asociaciones",
      "Podés acercarles a tus asociados una herramienta para vender de forma directa.",
    ],
  ] as const
  const faqs = [
    [
      "¿Cómo me sumo al programa?",
      "Escribinos por WhatsApp. Te damos un link y un código personal para identificar a los alojamientos que recomendás.",
    ],
    [
      "¿Cobro durante los 15 días de prueba?",
      "Durante la prueba gratuita todavía no hay un abono pago. Tu primera comisión se genera cuando el alojamiento paga por primera vez.",
    ],
    [
      "¿Qué pasa si el alojamiento tiene un descuento?",
      "La comisión se calcula sobre el abono ya descontado. Si el crédito cubre todo el abono, ese mes no se genera comisión.",
    ],
    [
      "¿Qué pasa si el alojamiento cambia de plan o se da de baja?",
      "Si cambia de plan, tu comisión se ajusta al nuevo importe que pague. Si se da de baja, dejás de generar comisiones por ese alojamiento.",
    ],
    [
      "¿Cómo explico que recibo una comisión?",
      "“Si te sumás con mi código, recibo una comisión por cada abono que pagues”. Podés incluir esa frase cuando compartís tu link.",
    ],
  ] as const

  return { steps, terms, faqs, profiles }
}
function Join() {
  return (
    <Button
      asChild
      className="min-h-14 rounded-full px-7 text-base font-semibold text-[var(--nq-on-primary)] shadow-lg shadow-primary/20 motion-safe:transition-transform motion-safe:hover:-translate-y-1"
    >
      <a href="#solicitud">
        Quiero ser embajador <ArrowRight aria-hidden />
      </a>
    </Button>
  )
}
const section = "scroll-mt-20 border-t border-black/10 py-14 sm:py-20"
export default async function Ambassadors({
  searchParams,
}: {
  searchParams: Promise<{ solicitud?: string }>
}) {
  const percent = await rpc<number | string>("referral_rate", {})
    .then(Number)
    .catch(() => null)
  const rate =
    percent === null ? "el porcentaje de tu código" : percent.toLocaleString("es-AR") + "%"
  const { steps, terms, faqs, profiles } = content(rate)
  return (
    <div
      style={{ ...landingTheme, "--nq-cyan": "#00758C" } as React.CSSProperties}
      className="nq-pagina bg-white text-[var(--nq-ink)] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4"
    >
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Embajadores")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={whatsapp}
        ctaLabel="WhatsApp"
        nav={[
          ["#como", "Cómo funciona"],
          ["#calculadora", "Calculadora"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <ReferralBanner />
      <main className="mx-auto max-w-6xl px-5">
        <section className="grid items-center gap-7 py-12 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-cyan-50 px-4 py-2 text-sm font-semibold text-[var(--nq-night)]">
              <span className="size-2 rounded-full bg-primary" />
              Programa de embajadores
            </p>
            <h1
              style={display}
              className="text-[clamp(2.1rem,5vw,3.75rem)] leading-[1.07] text-balance"
            >
              Recomendá Nos Quedamos{" "}
              <span className="bg-[linear-gradient(transparent_70%,var(--primary)_70%)]">
                {percent === null ? "· Comisión" : "· " + rate + " de comisión"}
              </span>{" "}
              sobre abonos pagados
            </h1>
            <p className={body + " max-w-lg"}>
              Recibís una comisión cada vez que el alojamiento paga su abono, mientras siga
              activo.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-5">
              <Join />
              <a href="#calculadora" className="font-semibold underline underline-offset-4">
                Calcular mi comisión
              </a>
            </div>
          </div>
          <Illustration />
        </section>
        <section id="como" className={section}>
          <h2 style={display} className={h2}>
            Cómo funciona
          </h2>
          <ol className="mt-9 grid gap-7 md:grid-cols-3">
            {steps.map(([Icon, label, text], i) => (
              <li key={label} className="rounded-3xl bg-neutral-50 p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <Icon
                    aria-hidden
                    className="size-12 rounded-2xl bg-primary p-3 text-[var(--nq-on-primary)]"
                  />
                  <span className="text-sm font-semibold text-neutral-600">Paso {i + 1}</span>
                </div>
                <h3 className="mt-6 text-xl font-bold">{label}</h3>
                <p className="mt-3 leading-relaxed text-neutral-700">{text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className={section + " grid items-start gap-8 lg:grid-cols-[1fr_2fr]"}>
          <h2 style={display} className={h2}>
            Condiciones del programa
          </h2>
          <table className="w-full text-left text-sm leading-relaxed sm:text-base">
            <caption className="sr-only">Condiciones para embajadores</caption>
            <tbody>
              {terms.map(([label, text]) => (
                <tr
                  key={label}
                  className="border-b border-black/10 align-top last:border-none"
                >
                  <th scope="row" className="w-1/3 py-4 pr-3 font-semibold">
                    {label}
                  </th>
                  <td className="py-4 text-neutral-700">{text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section id="calculadora" className={section}>
          <h2 style={display} className={h2}>
            Calculá cuánto cobrarías por mes
          </h2>
          <p className={body}>
            Elegí un plan y mové el control para probar distintas cantidades de alojamientos.
          </p>
          {percent !== null ? (
            <Calculator commissionPercent={percent} />
          ) : (
            <p>Consultá el porcentaje vigente con el equipo.</p>
          )}
          <p className="mt-4 text-sm leading-relaxed text-neutral-600">
            Ejemplo ilustrativo. Montos sin IVA. Depende de cuántos alojamientos estén activos
            y del plan que paguen.
          </p>
        </section>
        <section className={section}>
          <h2 style={display} className={h2}>
            ¿Para quién es?
          </h2>
          <ul className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {profiles.map(([Icon, label, text]) => (
              <li key={label} className="flex gap-4">
                <Icon aria-hidden className="size-12 shrink-0 rounded-full bg-cyan-50 p-3" />
                <div>
                  <h3 className="text-lg font-bold">{label}</h3>
                  <p className="mt-1 leading-relaxed text-neutral-700">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-[2rem] bg-cyan-50 p-6 sm:p-12">
          <h2 style={display} className={h2}>
            ¿Qué es Nos Quedamos?
          </h2>
          <p className={body}>
            Un motor de reservas propio para cada alojamiento, sin comisiones por reserva.
            <br />
            El huésped elige fechas, ve el precio final y paga la seña online.
            <br />
            15 días de prueba gratis. Plan Base {ars(plans.base.price)} y Pro{" "}
            {ars(plans.pro.price)} por mes.
          </p>
          <div className="mt-6 flex flex-wrap gap-5">
            {[
              ["/", "Conocé Nos Quedamos"],
              ["/alojamientos", "Explorá los alojamientos"],
            ].map(([href, text]) => (
              <ResourceLink
                key={href}
                href={href}
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
              >
                {text}
                <ArrowUpRight aria-hidden size={18} />
              </ResourceLink>
            ))}
          </div>
        </section>
        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 py-16 sm:py-24">
          <h2 style={display} className={h2 + " mb-7"}>
            Preguntas frecuentes
          </h2>
          {faqs.map(([q, a]) => (
            <details key={q} className="group border-b border-black/10">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-5 text-lg font-semibold">
                {q}
                <Plus
                  aria-hidden
                  className="shrink-0 group-open:rotate-45 motion-safe:transition-transform"
                />
              </summary>
              <p className="pb-6 leading-relaxed text-neutral-700">{a}</p>
            </details>
          ))}
        </section>
        <section className="mb-16 rounded-[2rem] bg-[var(--nq-night)] px-5 py-14 text-center text-white">
          <h2 className={h2 + " mb-7"} style={display}>
            ¿Ya sabés a quién recomendarle Nos Quedamos?
          </h2>
          <Join />
        </section>
        <RequestForm lead status={(await searchParams).solicitud} />
      </main>
      <SiteFooter />
    </div>
  )
}
