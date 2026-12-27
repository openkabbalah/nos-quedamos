import { ReferralBanner } from "@/components/referrals/public"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { createClient } from "@supabase/supabase-js"
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Users, Search } from "lucide-react"
import {
  SiteHeader,
  SiteFooter,
  MarketingExitLink,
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
  bookingLink,
  directoryLink,
  services,
  type Directory,
  type Filters,
  type Listing,
  type Params,
} from "@/lib/directory"
import { localDate } from "@/lib/dates"
import { pesos } from "@/lib/money"
import { supabaseUrl, publishableKey } from "@/lib/supabase/config"

import { rpc } from "@/lib/booking-server"
import { enabled } from "./server"
const itemUrl = (p: Listing) => (p.free ? "/alojamientos/aviso/" + p.slug : "/" + p.slug)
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
const pageSize = 12

async function listings(filters: Filters): Promise<Directory | null> {
  const url = process.env.SUPABASE_SERVER_URL || supabaseUrl
  if (!url || !publishableKey) return null
  const db = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await db.rpc("property_directory", { filters })
  if (error || !data || !enabled) return error ? null : data
  const free = await rpc<Directory>("free_directory", {
    filters,
    skip_rows: Math.max(0, (filters.pagina - 1) * pageSize - data.total),
    take_rows: pageSize - data.items.length,
  }).catch(() => null)
  return free
    ? { total: data.total + free.total, items: [...data.items, ...free.items] }
    : data
}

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

function photoUrl(photo: string | null, absolute = false) {
  if (!photo) return undefined
  try {
    const url = new URL(photo, site)
    if (url.protocol === "https:" || url.protocol === "http:")
      return !absolute && photo.startsWith("/") && !photo.startsWith("//") ? photo : url.href
  } catch {
    return undefined
  }
}
function Card({ item: p, filters }: { item: Listing; filters: Filters }) {
  const photo = photoUrl(p.photo) || "/sierras.svg"
  const optimize =
    photo.startsWith("/") ||
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/property-photos\//.test(
      photo,
    )
  const location = [p.locality, p.province].filter(Boolean).join(", ")
  const chips = Array.from(
    new Set([...(p.max_pets > 0 ? ["Acepta mascotas"] : []), ...p.amenities]),
  ).slice(0, 3)
  return (
    <MarketingExitLink
      href={p.free ? itemUrl(p) : bookingLink(p.slug, filters)}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm hover:shadow-lg"
    >
      <div className="relative aspect-[1.55] overflow-hidden bg-[#E6FBFE]">
        <Image
          unoptimized={!optimize}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 365px"
          fill
          alt={p.name}
          className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
          src={photo}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 wrap-anywhere">
        <strong className="self-start rounded-full bg-cyan-50 px-3 py-1 text-sm">
          {p.free ? "Consultá al dueño" : "Destacado"}
        </strong>
        <h2 style={display} className="text-2xl text-[#0B2A33]">
          {p.name}
        </h2>
        {location && (
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="shrink-0" size={16} />
            {location}
          </p>
        )}
        {p.capacity && (
          <p className="flex items-center gap-2 text-sm">
            <Users size={16} />
            Hasta {p.capacity} {p.capacity === 1 ? "persona" : "personas"}
          </p>
        )}
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <li
                key={p.free ? (services[chip as keyof typeof services] ?? chip) : chip}
                className="rounded-full bg-[#E6FBFE] px-3 py-1 text-xs font-medium text-[#075E6E]"
              >
                {p.free ? (services[chip as keyof typeof services] ?? chip) : chip}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-auto flex items-center justify-between gap-2 border-t border-black/10 pt-4 text-sm">
          {p.price != null ? (
            <span>
              Desde <strong className="text-lg">{pesos(BigInt(p.price))}</strong> por noche
            </span>
          ) : (
            "Consultá las tarifas"
          )}
          <ArrowRight className="shrink-0 rounded-full bg-primary p-2" size={34} />
        </p>
      </div>
    </MarketingExitLink>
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
      {result && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            numberOfItems: result.total,
            itemListElement: result.items.map((p, i) => ({
              "@type": "ListItem",
              position: offset + i + 1,
              item: {
                "@type": "LodgingBusiness",
                name: p.name,
                "@id": site + itemUrl(p) + "#alojamiento",
                priceRange:
                  p.price !== null
                    ? "Desde ARS " + pesos(BigInt(p.price)) + " por noche"
                    : undefined,
                url: site + itemUrl(p),
                image: photoUrl(p.photo, true),
                address:
                  p.locality || p.province
                    ? {
                        "@type": "PostalAddress",
                        addressLocality: p.locality ?? undefined,
                        addressRegion: p.province ?? undefined,
                      }
                    : undefined,
                petsAllowed: p.max_pets > 0,
              },
            })),
          }}
        />
      )}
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
