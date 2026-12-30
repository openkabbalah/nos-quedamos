import { Ban, CalendarDays, MessageCircle, Percent, Plus, Tag } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Logo } from "@/components/logo"
import { rpc } from "@/lib/booking-server"
import { dateRange, group, matches, pills, sampleNights, saving } from "@/lib/offers"
import { discount, money, today } from "../../supabase/functions/_shared/offer"
import { action, Brand, Footer } from "./brand"
import type { PublicOffer } from "./types"

export const dynamic = "force-dynamic"
export const metadata = {
  title: "Fechas Libres: ofertas de alojamientos | Nos Quedamos",
  description:
    "La misma escapada, pagando menos. Alojamientos con rebaja en sus fechas libres.",
}
const clean = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
const WHY = [
  [Percent, "Precio con rebaja"],
  [MessageCircle, "Hablás directo con el dueño"],
  [Ban, "Sin comisión para vos"],
] as const

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ donde?: string; cuando?: string }>
}) {
  const { donde = "", cuando = "" } = await searchParams
  const all = (await rpc<PublicOffer[]>("offer_public", {})) ?? []
  const now = today()
  const cards = group(
    all.filter(
      (o) =>
        clean(o.locality + " " + o.name).includes(clean(donde)) && matches(o, cuando, now),
    ),
  )
  return (
    <div className="min-h-dvh bg-[#F4F6F7] text-[#10252C]">
      <header className="bg-[#0B2A33] text-white">
        <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6">
          <div className="flex items-center justify-between gap-2">
            <Brand />
            <Link className={action} href="/ofertas/publicar">
              <Plus aria-hidden className="size-5" /> Publicá gratis
            </Link>
          </div>
          <p className="flex items-center gap-2 text-sm font-bold tracking-widest text-[#22D3EE]">
            <Tag aria-hidden className="size-5" /> OFERTAS EN FECHAS LIBRES
          </p>
          <h1 className="text-4xl leading-tight font-bold">
            La misma escapada, <span className="block text-[#22D3EE]">pagando menos.</span>
          </h1>
          <p className="text-[#D8E5E9]">
            Son días que quedaron sin reservar. Por eso el alojamiento los rebaja.
          </p>
          <ul className="grid grid-cols-3 gap-2 text-center text-xs">
            {WHY.map(([Icon, text]) => (
              <li
                key={text}
                className="grid content-start justify-items-center gap-1.5 rounded-2xl bg-[#15404C] px-1.5 py-3"
              >
                <Icon aria-hidden className="size-6 text-[#22D3EE]" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </header>
      <main className="mx-auto grid max-w-3xl grid-cols-1 gap-4 px-4 py-5">
        <h2 className="text-lg font-bold">¿Cuándo te querés ir?</h2>
        <nav aria-label="Fechas" className="flex flex-wrap gap-2">
          {pills(all, now).map((p) => (
            <Link
              key={p.id}
              scroll={false}
              aria-current={cuando === p.id ? "true" : undefined}
              href={
                "/ofertas?" +
                new URLSearchParams({
                  ...(p.id && { cuando: p.id }),
                  ...(donde && { donde }),
                })
              }
              className={`flex h-11 items-center rounded-full border-2 px-4 text-sm font-bold ${
                cuando === p.id
                  ? "border-[#0B2A33] bg-[#0B2A33] text-white"
                  : "border-[#C9D3D7] bg-white"
              }`}
            >
              {p.label}
            </Link>
          ))}
        </nav>
        <form className="flex gap-2">
          {cuando && <input type="hidden" name="cuando" value={cuando} />}
          <input
            className="h-11 min-w-0 flex-1 rounded-xl border border-[#C9D3D7] bg-white px-3"
            name="donde"
            aria-label="Zona o localidad"
            placeholder="¿A dónde? Zona o localidad"
            defaultValue={donde}
          />
          <button className="h-11 rounded-xl bg-[#0B2A33] px-5 font-bold text-white">
            Buscar
          </button>
        </form>
        {!cards.length && (
          <p className="py-6 text-center">Todavía no hay ofertas para esa búsqueda.</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {cards.map(({ best: o, dates }) => (
            <article
              key={o.offer}
              className="flex flex-col overflow-hidden rounded-3xl bg-white"
            >
              <div className="relative flex aspect-3/2 items-center justify-center bg-[#D5E2E6]">
                {o.photo ? (
                  <Image
                    unoptimized
                    src={o.photo}
                    alt={o.name}
                    width={640}
                    height={420}
                    className="size-full object-cover"
                  />
                ) : (
                  <Logo size={72} />
                )}
                <span className="absolute top-3 left-3 rounded-xl bg-[#22D3EE] px-3 py-1.5 text-2xl font-extrabold text-[#0B2A33]">
                  {discount(o)}% OFF
                </span>
              </div>
              <p className="bg-[#E0F9FD] px-4 py-2.5">
                <strong>Te ahorrás {money(saving(o))}</strong> en {sampleNights(o)}{" "}
                {sampleNights(o) === 1 ? "noche" : "noches"}
                {o.perPerson && ", por persona"}
              </p>
              <div className="flex flex-1 flex-col gap-2.5 p-4">
                <p className="flex gap-2 font-bold text-[#0E7490]">
                  <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0" />
                  <span>
                    {dateRange(o)}
                    {dates.length > 1 && (
                      <span className="block text-sm font-semibold">
                        y {dates.length - 1} {dates.length === 2 ? "fecha" : "fechas"} más
                      </span>
                    )}
                  </span>
                </p>
                <div>
                  <h2 className="text-lg font-bold">{o.name}</h2>
                  <p className="text-sm text-[#47606A]">
                    {o.locality}
                    {o.guests ? " · " + o.guests + " personas" : ""}
                  </p>
                </div>
                <p className="mt-auto text-sm text-[#47606A]">
                  <s>{money(o.normal)}</s>{" "}
                  <strong className="text-2xl text-[#10252C]">{money(o.price)}</strong>{" "}
                  {o.perPerson ? "por persona y noche" : "por noche"}
                </p>
                <Link
                  href={"/ofertas/" + o.offer}
                  className="flex h-12 items-center justify-center rounded-xl bg-[#22D3EE] font-bold text-[#0B2A33]"
                >
                  Quiero esta oferta
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  )
}
