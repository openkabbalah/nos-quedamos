import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import {
  SiteHeader,
  SiteFooter,
  landingTheme,
  display,
  site,
  contact,
  trialText,
} from "@/components/landing/site"
import { towns, townSlug, townPath, pageSize } from "@/lib/towns"
import { directoryFilters, type Params } from "@/lib/directory"
import { Card, ItemList } from "../../cards"
import { localListings } from "../../listings"
import { enabled } from "../../server"

export const dynamic = "force-dynamic"
type Props = { params: Promise<{ localidad: string }>; searchParams: Promise<Params> }

async function load({ params, searchParams }: Props) {
  const { localidad } = await params
  const town = towns.find((t) => townSlug(t) === localidad)
  if (!town) notFound()
  const page = directoryFilters(await searchParams).pagina
  const result = await localListings(town, page)
  if (page > 1 && !result.items.length) notFound()
  return { town, page, result }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { town, page, result } = await load(props)
  const title = `Alojamientos en ${town}, Córdoba${page > 1 ? " · Página " + page : ""} | Nos Quedamos`
  const description = result.total
    ? `Explorá alojamientos en ${town}, Córdoba. Mirá fotos, capacidad y tarifas para organizar tu estadía y contactá directamente al alojamiento.`
    : `¿Tenés un alojamiento en ${town}, Córdoba? Publicá gratis tu aviso en Nos Quedamos para que los viajeros puedan consultarte.`
  const canonical = site + townPath(town, page)
  return {
    title,
    description,
    metadataBase: new URL(site),
    alternates: { canonical },
    robots: { index: result.total > 0, follow: true },
    openGraph: { title, description, url: canonical, locale: "es_AR", type: "website" },
  }
}

export default async function Page(props: Props) {
  const { town, page, result } = await load(props)
  const { total, items } = result
  return (
    <div style={landingTheme} className="nq-pagina bg-white text-[#0B2A33]">
      <SiteHeader
        cta={contact(trialText)}
        nav={[["/alojamientos", "Todos los alojamientos"]]}
      />
      <ItemList result={result} offset={(page - 1) * pageSize} />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-16">
        <Link className="font-semibold underline underline-offset-4" href="/alojamientos">
          ← Volver al directorio
        </Link>
        <header className="my-8">
          <p className="mb-3 font-semibold text-[#075E6E]">Sierras de Córdoba</p>
          <h1 style={display} className="text-4xl text-balance sm:text-6xl">
            Alojamientos en {town}
          </h1>
          <p className="mt-5 text-lg">
            {total
              ? `Ya hay ${total} ${total === 1 ? "alojamiento publicado" : "alojamientos publicados"} en ${town}.`
              : `Todavía no hay alojamientos publicados en ${town}.`}
          </p>
          {total > 0 && (
            <p className="mt-2 max-w-2xl text-[#47606A]">
              En los destacados, elegí tus fechas en el sistema de reservas simple. En los
              avisos gratuitos, consultá la disponibilidad con el dueño.
            </p>
          )}
        </header>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card
              key={String(!!item.free) + item.slug}
              item={item}
              filters={directoryFilters({})}
            />
          ))}
        </div>
        {total > pageSize && (
          <nav
            aria-label="Páginas de resultados"
            className="mt-6 flex justify-between gap-4 font-semibold underline"
          >
            {page > 1 && <Link href={townPath(town, page - 1)}>← Anterior</Link>}
            {page * pageSize < total && (
              <Link className="ml-auto" href={townPath(town, page + 1)}>
                Siguiente →
              </Link>
            )}
          </nav>
        )}
        {enabled && (
          <section className="mt-10 rounded-3xl bg-cyan-50 p-6 sm:p-10">
            <h2 style={display} className="mb-5 text-2xl">
              ¿Tenés un alojamiento en {town}?
            </h2>
            <Link
              className="inline-block rounded-full bg-primary px-5 py-3 font-bold text-[#05333D]"
              href="/alojamientos/publicar"
            >
              Publicá gratis tu alojamiento
            </Link>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
