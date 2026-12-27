import { ReferralBanner } from "@/components/referrals/public"
import type { Metadata } from "next"
import { Card, ItemList } from "./cards"
import { listings, pageSize } from "./listings"
import { towns, townPath } from "@/lib/towns"
import Link from "next/link"
import { ArrowRight, ChevronLeft, ChevronRight, Search } from "lucide-react"
import {
  SiteHeader,
  SiteFooter,
  JsonLd,
  landingTheme,
  display,
  site,
  contact,
  trialText,
  breadcrumbJsonLd,
} from "@/components/landing/site"
import {
  directoryFilters,
  dateIssue,
  directoryLink,
  services,
  type Filters,
  type Params,
} from "@/lib/directory"
import { localDate } from "@/lib/dates"

import { enabled } from "./server"
const path = "/alojamientos"
const title = "Alojamientos con reserva directa | Nos Quedamos"
const description =
  "Encontrá cabañas, bungalows y posadas por localidad, fechas, precio por noche, capacidad y servicios. Reservá directo con el alojamiento."
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: site + path, locale: "es_AR", type: "website" },
}
export const dynamic = "force-dynamic"
function FilterBar({ filters: f }: { filters: Filters }) {
  const input =
    "mt-1 block w-full min-w-0 rounded-xl border border-[#CDDCE0] bg-white px-3 py-2 text-base font-normal text-[#0B2A33]"
  const options = [["mascotas", "Acepta mascotas"], ...Object.entries(services)]
  return (
    <form
      action={path}
      method="get"
      role="search"
      className="md:sticky md:top-[68px] z-20 md:max-h-[65dvh] md:overflow-auto rounded-2xl border border-black/10 bg-white p-3 shadow-lg sm:p-5"
    >
      <div className="grid grid-cols-2 items-end gap-3 text-sm font-semibold text-[#0B2A33] md:grid-cols-4">
        <label>
          Nombre
          <input
            className={input}
            name="nombre"
            type="search"
            maxLength={100}
            placeholder="Alojamiento"
            defaultValue={f.nombre}
          />
        </label>
        <label>
          Localidad o zona
          <input
            className={input}
            name="zona"
            type="search"
            maxLength={100}
            placeholder="¿Adónde vas?"
            defaultValue={f.zona}
          />
        </label>
        <label>
          Personas (mín.)
          <input
            className={input}
            name="personas"
            type="number"
            min="1"
            max="100"
            placeholder="1"
            defaultValue={f.personas}
          />
        </label>
        <label>
          Máx. por noche ($)
          <input
            className={input}
            name="precio"
            type="number"
            min="1"
            max="999999999"
            placeholder="Sin límite"
            defaultValue={f.precio}
          />
        </label>
        <label>
          Llegada
          <input
            type="date"
            className={input}
            name="desde"
            min={localDate(new Date())}
            defaultValue={f.desde}
          />
        </label>
        <label>
          Salida
          <input
            type="date"
            className={input}
            name="hasta"
            min={localDate(new Date())}
            defaultValue={f.hasta}
          />
        </label>
        <label>
          Ordenar por
          <select className={input} name="orden" defaultValue={f.orden ?? ""}>
            <option value="">Nombre</option>
            <option value="asc">Menor precio</option>
            <option value="desc">Mayor precio</option>
          </select>
        </label>
        <button className="flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 font-bold hover:bg-[#5DE6F9]">
          <Search size={17} />
          Buscar
        </button>
        <Link
          href={path}
          className="self-center text-center underline underline-offset-4 md:hidden"
        >
          Limpiar filtros
        </Link>
      </div>
      <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1 text-sm md:flex-wrap">
        {options.map(([key, label]) => (
          <label
            key={key}
            className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-black/15 px-3 py-2 has-checked:border-[#0095B3] has-checked:bg-[#E6FBFE]"
          >
            <input
              className="size-4 accent-[#0B2A33]"
              type="checkbox"
              value="1"
              name={key}
              defaultChecked={key === "mascotas" ? !!f.mascotas : f.servicios.includes(key)}
            />
            {label}
          </label>
        ))}
        <Link
          href={path}
          className="ml-auto hidden px-2 py-1 font-semibold underline underline-offset-4 md:block"
        >
          Limpiar filtros
        </Link>
      </div>
    </form>
  )
}

export default async function Page({ searchParams }: { searchParams: Promise<Params> }) {
  const filters = directoryFilters(await searchParams)
  const issue = dateIssue(filters)
  const result = issue ? null : await listings(filters)
  const page = filters.pagina
  const offset = (page - 1) * pageSize
  const cta = contact(trialText)
  return (
    <div style={landingTheme} className="nq-pagina bg-white text-[#0B2A33]">
      <SiteHeader
        cta={cta}
        nav={[
          ["/#planes", "Planes"],
          ["/#preguntas", "Preguntas"],
        ]}
      />
      <ReferralBanner />
      <JsonLd data={breadcrumbJsonLd(path, "Alojamientos")} />
      {result && <ItemList result={result} offset={offset} />}
      <main className="mx-auto max-w-6xl px-4 sm:px-5">
        <div className="py-9 text-center sm:py-14">
          <h1 style={display} className="text-4xl text-balance sm:text-6xl">
            Alojamientos con reserva directa
          </h1>
          <p className="mt-4 text-lg text-[#47606A]">
            Elegí dónde quedarte y reservá directo con el alojamiento.
          </p>
        </div>
        {enabled && (
          <Link
            className="mb-4 inline-block font-semibold underline"
            href="/alojamientos/publicar"
          >
            Publicá gratis tu alojamiento
          </Link>
        )}
        <FilterBar key={directoryLink(filters, page)} filters={filters} />
        {issue ? (
          <p role="alert" className="my-6 rounded-xl border p-4">
            {issue}
          </p>
        ) : result ? (
          <section aria-label="Resultados" className="py-8">
            <p role="status" className="mb-5 font-semibold">
              {result.total} {result.total === 1 ? "alojamiento" : "alojamientos"}
            </p>
            {result.items.length > 0 && (
              <p className="mb-5 text-sm text-neutral-600">
                Capacidad por unidad.{" "}
                {filters.desde
                  ? "En los destacados mostramos el promedio por noche para las fechas y las personas elegidas."
                  : "Elegí fechas para ver disponibilidad y el precio de tu estadía."}
              </p>
            )}
            {result.items.length ? (
              [false, true].map((free) => {
                const items = result.items.filter((p) => !!p.free === free)
                return (
                  items.length > 0 && (
                    <div className="mb-8" key={String(free)}>
                      {free && (
                        <h2 className="mb-4 text-xl font-semibold">
                          {filters.desde
                            ? "Sin disponibilidad confirmada"
                            : "Avisos gratuitos"}
                        </h2>
                      )}
                      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((p) => (
                          <Card filters={filters} item={p} key={p.slug} />
                        ))}
                      </div>
                    </div>
                  )
                )
              })
            ) : (
              <div className="rounded-2xl bg-[#F4FAFB] px-4 py-14 text-center">
                <h2 className="text-2xl font-bold">
                  {result.total
                    ? "No hay más alojamientos en esta página."
                    : "No encontramos alojamientos con esos filtros."}
                </h2>
                <a
                  className="mt-3 inline-block underline"
                  href={result.total ? directoryLink(filters, 1) : path}
                >
                  {result.total
                    ? "Volvé a la primera página"
                    : "Probá con otra zona o limpiá los filtros"}
                </a>
              </div>
            )}
            {result.total > pageSize && (
              <nav
                aria-label="Páginas del directorio"
                className="mt-8 flex justify-center gap-6 font-semibold"
              >
                {page > 1 && (
                  <a className="flex gap-1" href={directoryLink(filters, page - 1)}>
                    <ChevronLeft />
                    Anterior
                  </a>
                )}
                {offset + pageSize < result.total && (
                  <a className="flex gap-1" href={directoryLink(filters, page + 1)}>
                    Siguiente
                    <ChevronRight />
                  </a>
                )}
              </nav>
            )}
          </section>
        ) : (
          <p className="py-12 text-center" role="alert">
            No pudimos cargar los alojamientos. Volvé a intentar en unos minutos.
          </p>
        )}
        <nav aria-label="Localidades de Córdoba" className="mt-8">
          <h2 style={display} className="text-2xl">
            Explorá las sierras de Córdoba
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {towns.map((town) => (
              <Link
                key={town}
                href={townPath(town)}
                className="rounded-full border border-cyan-200 px-4 py-3 text-sm font-semibold hover:bg-cyan-50"
              >
                {town}
              </Link>
            ))}
          </div>
        </nav>
        <div className="my-10 rounded-3xl bg-[#0B2A33] px-5 py-10 text-center">
          <a
            className="inline-flex items-center gap-3 rounded-full bg-primary px-5 py-4 font-bold text-[#0B2A33]"
            href={cta}
          >
            ¿Tenés un alojamiento? Probalo 15 días gratis <ArrowRight className="shrink-0" />
          </a>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
