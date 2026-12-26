import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { almaCalma, rutaCasoAlmaCalma as path } from "@/content/casos/alma-calma"
import { Cta, Quote, Table, body, h2, note } from "@/components/landing/content"
import {
  JsonLd,
  SiteFooter,
  SiteHeader,
  MarketingExitLink,
  ars,
  breadcrumbJsonLd,
  contact,
  display,
  faqJsonLd,
  landingTheme,
  organizationJsonLd,
  site,
  softwareJsonLd,
  trialText,
  webPageJsonLd,
} from "@/components/landing/site"

const title = "Cómo Alma Calma recibe reservas directas con Nos Quedamos"
const description =
  "En Agua de Oro, Córdoba, Roly administra los bungalows de Alma Calma. Con el plan Pro recibe señas por Mercado Pago y conecta la disponibilidad con Airbnb y Booking."
const image = "/alma-calma/p153.jpg"

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: almaCalma.publicado, follow: true },
  openGraph: {
    title,
    description,
    url: site + path,
    images: [image],
    locale: "es_AR",
    type: "article",
  },
}

const faqs = [
  [
    "¿Dónde queda Alma Calma?",
    "Alma Calma es un complejo de bungalows en Agua de Oro, en las Sierras Chicas de Córdoba, Argentina.",
  ],
  [
    "¿Cómo se reserva directamente en Alma Calma?",
    "Entrá a nosquedamos.com.ar/alma-calma, elegí tus fechas y consultá los bungalows disponibles y el precio final.",
  ],
  [
    "¿Cómo se confirma la reserva con Mercado Pago?",
    "Cuando Mercado Pago aprueba el pago de la seña, Nos Quedamos confirma la reserva automáticamente.",
  ],
  [
    "¿Cómo conecta Alma Calma sus reservas con Airbnb y Booking?",
    "Con el plan Pro, cada unidad comparte fechas ocupadas mediante iCal. Nos Quedamos consulta los calendarios externos cada 15 minutos y las plataformas los leen a su propio ritmo.",
  ],
] as const

function DatosEstructurados() {
  const page = webPageJsonLd(path, title, description)
  const url = site + path
  return (
    <>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd
        data={{
          ...page,
          mainEntity: { "@id": url + "#article" },
          breadcrumb: { "@id": url + "#breadcrumb" },
        }}
      />
      <JsonLd data={{ ...breadcrumbJsonLd(path, "Alma Calma"), "@id": url + "#breadcrumb" }} />
      <JsonLd
        data={{
          ...faqJsonLd(faqs),
          "@id": url + "#preguntas",
          isPartOf: { "@id": page["@id"] },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          "@id": url + "#article",
          headline: title,
          description,
          image: site + image,
          inLanguage: "es-AR",
          mainEntityOfPage: { "@id": page["@id"] },
          publisher: page.publisher,
          author: page.publisher,
          about: [
            page.about,
            {
              "@type": "LodgingBusiness",
              "@id": site + "/alma-calma#lodging",
              name: "Alma Calma",
              url: site + "/alma-calma",
            },
          ],
        }}
      />
    </>
  )
}

const section = "mx-auto max-w-4xl scroll-mt-20 px-5 py-14"
const anchor = "font-semibold text-[#0095B3] underline underline-offset-4"

export default function CasoAlmaCalma() {
  const cta = contact(trialText)
  const {
    publicado,
    cantidadUnidades,
    fechaSalidaEnVivo,
    reservasDirectas,
    comisionAhorradaCentavos,
    ocupacionPorcentaje,
    cita,
  } = almaCalma
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      {publicado && <DatosEstructurados />}
      <SiteHeader
        cta={cta}
        nav={[
          ["#alojamiento", "El alojamiento"],
          ["#solucion", "La solución"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <main>
        <article>
          <header className={section}>
            <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
              <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Alma Calma
            </nav>
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
              {title}
            </h1>
            <p className={body}>{description}</p>
            <Image
              src={image}
              alt="Bungalows de Alma Calma en Agua de Oro, Córdoba"
              width={1200}
              height={675}
              sizes="(max-width: 900px) 100vw, 856px"
              className="mt-8 aspect-video w-full rounded-3xl object-cover"
            />
          </header>
          <section id="alojamiento" className="scroll-mt-20 bg-[#F5F8F9]">
            <div className={section}>
              <h2 className={h2} style={display}>
                Bungalows en las Sierras Chicas de Córdoba
              </h2>
              <p className={body}>
                Alma Calma fue el primer cliente de Nos Quedamos. Roly administra el complejo
                en Agua de Oro. En su{" "}
                <MarketingExitLink href="/alma-calma" className={anchor}>
                  motor de reservas
                </MarketingExitLink>
                , los huéspedes pueden explorar los bungalows, elegir fechas y consultar el
                precio final de la estadía.
              </p>
              {cantidadUnidades !== null && (
                <p className={note}>Cantidad de unidades: {cantidadUnidades}</p>
              )}
              {fechaSalidaEnVivo !== null && (
                <p className={note}>
                  Motor de reservas en funcionamiento desde {fechaSalidaEnVivo}.
                </p>
              )}
            </div>
          </section>
          <section className={section}>
            <h2 className={h2} style={display}>
              El desafío de depender de las plataformas
            </h2>
            <p className={body}>
              Airbnb y Booking ayudan a que nuevos huéspedes descubran el complejo. Si todas
              las reservas pasan por esos canales, el alojamiento queda sujeto a sus
              condiciones y comisiones incluso cuando alguien ya conoce el lugar y quiere
              volver.
            </p>
            <p className={body}>
              El desafío para Alma Calma es ofrecer también una forma de reservar directamente
              y mantener la disponibilidad de cada bungalow al día en los distintos canales.
            </p>
          </section>
          <section id="solucion" className="scroll-mt-20 bg-[#F5F8F9]">
            <div className={section}>
              <h2 className={h2} style={display}>
                Cómo usa Roly el plan Pro
              </h2>
              <p className={body}>
                Alma Calma presenta los bungalows con una plantilla propia e incorpora reseñas.
                Roly también usa WhatsApp para atender consultas. Quien ya eligió sus fechas
                puede completar la reserva en el motor de Alma Calma.
              </p>
              <h3 className="mt-8 text-xl font-semibold">Seña y confirmación</h3>
              <p className={body}>
                Mientras el huésped paga la seña, las fechas quedan apartadas unos minutos.
                Cuando{" "}
                <Link className={anchor} href="/motor-de-reservas-mercado-pago">
                  Mercado Pago
                </Link>{" "}
                aprueba el pago, la reserva se confirma automáticamente. Nos Quedamos cobra un
                abono fijo sin comisión por reserva directa. Mercado Pago puede aplicar sus
                propios costos.
              </p>
              <h3 className="mt-8 text-xl font-semibold">Un calendario por bungalow</h3>
              <p className={body}>
                Cada unidad tiene su propio enlace iCal para{" "}
                <Link className={anchor} href="/sincronizar-airbnb-booking">
                  sincronizar Airbnb y Booking
                </Link>
                . Se comparten las fechas ocupadas. Los precios y datos personales quedan fuera
                del intercambio. Como las actualizaciones son periódicas, el riesgo de reservas
                dobles se reduce, pero sigue existiendo.
              </p>
            </div>
          </section>
          {reservasDirectas !== null &&
            comisionAhorradaCentavos !== null &&
            ocupacionPorcentaje !== null && (
              <section className={section}>
                <h2 className={h2} style={display}>
                  Resultados
                </h2>
                <Table
                  head={["Indicador", "Alma Calma"]}
                  rows={[
                    ["Reservas directas", String(reservasDirectas)],
                    ["Comisión ahorrada", ars(comisionAhorradaCentavos / 100)],
                    ["Ocupación", ocupacionPorcentaje.toLocaleString("es-AR") + "%"],
                  ]}
                />
              </section>
            )}
          {cita.texto !== null && cita.cargo !== null && (
            <section className={section}>
              <h2 className={h2} style={display}>
                Testimonio
              </h2>
              <Quote>{cita.texto}</Quote>
              <p className={note}>Roly · {cita.cargo}</p>
            </section>
          )}
          <section id="preguntas" className={section}>
            <h2 className={h2} style={display}>
              Preguntas frecuentes
            </h2>
            <div className="mt-8 divide-y divide-black/10">
              {faqs.map(([q, a]) => (
                <div key={q} className="py-6">
                  <h3 className="text-lg">{q}</h3>
                  <p className="mt-2 leading-relaxed text-[#47606A]">{a}</p>
                </div>
              ))}
            </div>
          </section>
        </article>
        <section className="bg-[#0B2A33] text-center text-white">
          <div className={section}>
            <h2 className={h2} style={display}>
              ¿Querés recibir reservas directas en tu alojamiento?
            </h2>
            <p className="my-6 text-lg text-white/80">
              Probá el plan Pro con tus unidades y tarifas. Te ayudamos con la configuración
              inicial.
            </p>
            <Cta link={cta} light />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
