import { ArrowLeft, CalendarDays, Check, MapPin, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { rpc } from "@/lib/booking-server"
import { dateRange, sampleNights, saving } from "@/lib/offers"
import { discount, money } from "../../../supabase/functions/_shared/offer"
import { action, Brand, Footer } from "../brand"
import type { PublicOffer } from "../types"

export const dynamic = "force-dynamic"
type Props = { params: Promise<{ id: string }> }

async function load(params: Props["params"]) {
  const { id } = await params
  const all = (await rpc<PublicOffer[]>("offer_public", {})) ?? []
  return all.filter((o) => o.offer === id)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [o] = await load(params)
  if (!o) return { title: "Fechas Libres | Nos Quedamos" }
  const title = `${o.name}: ${discount(o)}% OFF | Fechas Libres`
  const description = `${o.locality}. ${dateRange(o)}: ${money(o.price)} por noche.`
  return {
    title,
    description,
    openGraph: { title, description, images: o.photo ? [o.photo] : undefined },
  }
}

export default async function Page({ params }: Props) {
  const dates = await load(params)
  if (!dates.length) notFound()
  const o = dates[0],
    d = o.details ?? {}
  const photos = [o.photo, ...(d.photos ?? [])].filter(Boolean) as string[]
  const rules = [
    d.checkin && ["Entrada", d.checkin + " h"],
    d.checkout && ["Salida", d.checkout + " h"],
    d.minNights && ["Mínimo", d.minNights + (d.minNights === 1 ? " noche" : " noches")],
    d.deposit && ["Seña", d.deposit],
    d.cancel && ["Cancelación", d.cancel],
    o.terms && ["Condiciones", o.terms],
  ].filter(Boolean) as string[][]
  const card = "grid gap-3 rounded-3xl bg-white p-4"
  return (
    <div className="min-h-dvh bg-[#F4F6F7] text-[#10252C]">
      <header className="bg-[#0B2A33] text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-4">
          <Brand />
          <Link className={action} href="/ofertas">
            <ArrowLeft aria-hidden className="size-5" /> Ver ofertas
          </Link>
        </div>
      </header>
      <main className="mx-auto grid max-w-2xl gap-4 px-4 py-4">
        {photos.length > 0 && (
          <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto">
            {photos.map((src, i) => (
              <Image
                key={src}
                unoptimized
                src={src}
                alt={`${o.name}, foto ${i + 1}`}
                width={960}
                height={640}
                className={`aspect-3/2 shrink-0 snap-start rounded-3xl object-cover ${
                  photos.length > 1 ? "w-[88%]" : "w-full"
                }`}
              />
            ))}
          </div>
        )}
        <div>
          <h1 className="text-3xl font-bold">{o.name}</h1>
          <p className="text-[#47606A]">
            {[d.kind, o.locality, o.guests && o.guests + " personas"]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        {dates.map((x) => (
          <section key={x.id} className={card}>
            <p className="flex items-center gap-2 font-bold text-[#0E7490]">
              <CalendarDays aria-hidden className="size-5" /> {dateRange(x)}
              <span className="ml-auto rounded-lg bg-[#22D3EE] px-2 py-1 font-extrabold text-[#0B2A33]">
                {discount(x)}% OFF
              </span>
            </p>
            <p className="text-sm text-[#47606A]">
              <s>{money(x.normal)}</s>{" "}
              <strong className="text-3xl text-[#10252C]">{money(x.price)}</strong>{" "}
              {x.perPerson ? "por persona y noche" : "por noche"}
            </p>
            <p className="rounded-xl bg-[#E0F9FD] px-3 py-2">
              <strong>Te ahorrás {money(saving(x))}</strong> en {sampleNights(x)}{" "}
              {sampleNights(x) === 1 ? "noche" : "noches"}
              {x.perPerson && ", por persona"}
            </p>
            <form action={"/ofertas/consultar/" + x.id} method="post" target="_blank">
              <button className="h-13 w-full rounded-xl bg-[#22D3EE] text-lg font-bold text-[#0B2A33]">
                Consultar por WhatsApp
              </button>
            </form>
          </section>
        ))}
        {(d.about || d.amenities) && (
          <section className={card}>
            <h2 className="text-lg font-bold">El lugar</h2>
            {d.about && <p className="whitespace-pre-line">{d.about}</p>}
            {d.amenities && (
              <ul className="grid grid-cols-2 gap-2">
                {d.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2">
                    <Check aria-hidden className="size-5 text-[#0E7490]" /> {a}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {rules.length > 0 && (
          <section className={card}>
            <h2 className="text-lg font-bold">Antes de reservar</h2>
            <dl className="grid gap-2">
              {rules.map(([term, value]) => (
                <div key={term}>
                  <dt className="inline font-bold">{term}: </dt>
                  <dd className="inline">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {(d.maps || d.instagram) && (
          <section className={card}>
            <h2 className="text-lg font-bold">Conocé el lugar</h2>
            {d.maps && (
              <a
                className="flex items-center gap-2 font-semibold underline"
                href={d.maps}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                <MapPin aria-hidden className="size-5" /> Ver ubicación y opiniones en Google
              </a>
            )}
            {d.instagram && (
              <a
                className="font-semibold underline"
                href={"https://www.instagram.com/" + d.instagram}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                Instagram: @{d.instagram}
              </a>
            )}
          </section>
        )}
        <section className={card}>
          <h2 className="text-lg font-bold">Cómo funciona</h2>
          <ol className="grid list-decimal gap-1 pl-5">
            <li>Consultás por WhatsApp.</li>
            <li>El alojamiento te confirma fechas y precio.</li>
            <li>Arreglás la reserva directo con ellos.</li>
          </ol>
          <p className="flex gap-2 text-sm text-[#47606A]">
            <ShieldCheck aria-hidden className="size-5 shrink-0" />
            Antes de pagar una seña, verificá el alojamiento y pedí las condiciones por
            escrito.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  )
}
