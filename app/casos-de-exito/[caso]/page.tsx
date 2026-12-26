import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Cta, body, h2, note } from "@/components/landing/content"
import {
  JsonLd,
  MarketingExitLink,
  SiteFooter,
  SiteHeader,
  breadcrumbJsonLd,
  contact,
  display,
  landingTheme,
  site,
  trialText,
  webPageJsonLd,
} from "@/components/landing/site"
import { casos, rutaCaso } from "@/content/casos/lista"

// Alma Calma tiene su propia página; acá salen los que recién se suman.
const nuevos = casos.filter((c) => c.datos)

export const dynamicParams = false
export function generateStaticParams() {
  return nuevos.map((c) => ({ caso: c.clave }))
}

type Props = { params: Promise<{ caso: string }> }

const buscar = async (params: Props["params"]) => {
  const { caso } = await params
  return nuevos.find((c) => c.clave === caso)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await buscar(params)
  if (!c) return {}
  const title = c.nombre + ": reservas directas con Nos Quedamos"
  const path = rutaCaso(c.clave)
  return {
    title,
    description: c.bajada,
    metadataBase: new URL(site),
    alternates: { canonical: path },
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description: c.bajada,
      url: site + path,
      images: [c.portada],
      locale: "es_AR",
      type: "article",
    },
  }
}

const section = "mx-auto max-w-4xl px-5 py-14"

export default async function Caso({ params }: Props) {
  const c = await buscar(params)
  if (!c) notFound()
  const path = rutaCaso(c.clave)
  const cta = contact(trialText)
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      <JsonLd data={webPageJsonLd(path, c.nombre, c.bajada)} />
      <JsonLd data={breadcrumbJsonLd(path, c.nombre)} />
      <SiteHeader cta={cta} nav={[]} />
      <main>
        <article>
          <header className={section}>
            <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
              <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span>{" "}
              <Link href="/casos-de-exito">Casos de éxito</Link> <span aria-hidden>›</span>{" "}
              {c.nombre}
            </nav>
            <p className="mt-6 text-sm font-semibold text-[#05708A]">
              {c.lugar} · Se sumó en diciembre de 2026
            </p>
            <h1 className="mt-2 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
              {c.nombre} ya tiene su motor de reservas
            </h1>
            <p className={body}>{c.bajada}</p>
            <MarketingExitLink
              href={"/" + c.reservas}
              className="mt-6 inline-block rounded-full bg-[#0B2A33] px-7 py-4 font-semibold text-white"
            >
              Ver su página de reservas →
            </MarketingExitLink>
            {/* eslint-disable-next-line @next/next/no-img-element -- fotos propias y de Supabase */}
            <img
              src={c.portada}
              alt={c.nombre + ", " + c.lugar}
              className="mt-8 aspect-video w-full rounded-3xl object-cover"
              style={c.recorte && { objectPosition: c.recorte.foco }}
            />
          </header>
          <section className="bg-[#F5F8F9]">
            <div className={section}>
              <h2 className={h2} style={display}>
                Lo que ofrece
              </h2>
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {c.unidades?.map((u) => (
                  <li key={u} className="rounded-2xl bg-white px-5 py-4 font-semibold">
                    {u}
                  </li>
                ))}
              </ul>
              <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {c.datos?.map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-white p-4">
                    <dt className="text-sm text-[#5B7078]">{k}</dt>
                    <dd className="text-xl" style={display}>
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
          <section className={section}>
            <h2 className={h2} style={display}>
              Cómo reserva un huésped
            </h2>
            <p className={body}>
              Entra a nosquedamos.com.ar/{c.reservas}, elige sus fechas, ve qué está libre y
              conoce el precio final antes de reservar.
            </p>
            <p className={body}>{c.cobro}</p>
            <p className={note}>Nos Quedamos no cobra comisión por reserva directa.</p>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {c.fotos?.map((f, i) => (
                // eslint-disable-next-line @next/next/no-img-element -- fotos propias y de Supabase
                <img
                  key={f}
                  src={f}
                  alt={c.nombre + ", foto " + (i + 2)}
                  loading="lazy"
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              ))}
            </div>
          </section>
          <section className="bg-[#F5F8F9]">
            <div className={section}>
              <h2 className={h2} style={display}>
                Los resultados, con datos reales
              </h2>
              <p className={body}>
                Recién empieza. Cuando tenga una temporada de reservas vamos a contar acá cómo
                le fue, con sus propios números.
              </p>
            </div>
          </section>
        </article>
        <section className="bg-[#0B2A33] text-center text-white">
          <div className={section}>
            <h2 className={h2} style={display}>
              ¿Querés tu alojamiento acá?
            </h2>
            <p className="my-6 text-lg text-white/80">
              Probalo 15 días gratis. Te ayudamos con la configuración inicial.
            </p>
            <Cta link={cta} light />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
