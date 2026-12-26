import type { Metadata } from "next"
import Link from "next/link"
import { casos, rutaCaso } from "@/content/casos/lista"
import {
  JsonLd,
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

const path = "/casos-de-exito"
const title = "Alojamientos que ya reciben reservas con Nos Quedamos"
const description =
  "Conocé a los primeros alojamientos que sumaron el sistema de reservas simple: cómo se presentan y cómo reciben sus reservas directas."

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
    images: [casos[0].portada],
    locale: "es_AR",
    type: "website",
  },
}

export default function Casos() {
  return (
    <div style={landingTheme} className="nq-pagina bg-white">
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Casos de éxito")} />
      <SiteHeader cta={contact(trialText)} nav={[]} />
      <main className="mx-auto max-w-6xl px-5 py-14">
        <h1 className="max-w-3xl text-4xl text-balance sm:text-6xl" style={display}>
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#47606A]">{description}</p>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2">
          {casos.map((c) => (
            <li key={c.clave}>
              <Link href={rutaCaso(c.clave)} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element -- fotos propias y de Supabase */}
                <img
                  src={c.portada}
                  alt={c.nombre}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-3xl object-cover transition group-hover:brightness-90"
                  style={c.recorte && { objectPosition: c.recorte.foco }}
                />
                <p className="mt-4 text-sm font-semibold text-[#05708A]">{c.lugar}</p>
                <h2 className="text-2xl" style={display}>
                  {c.nombre}
                </h2>
                <p className="mt-1 text-[#47606A]">{c.bajada}</p>
                <span className="mt-2 inline-block font-semibold underline underline-offset-4">
                  Ver su historia
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  )
}
