import Image from "next/image"
import Link from "next/link"
import { rpc } from "@/lib/booking-server"
import { discount, money, shortDate } from "../../supabase/functions/_shared/offer"
import type { PublicOffer } from "./types"

export const dynamic = "force-dynamic"
export const metadata = {
  title: "Fechas Libres: ofertas de alojamientos | Nos Quedamos",
  description: "Fechas libres con precio especial. Consultás directo con el alojamiento.",
}
const clean = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ donde?: string; desde?: string }>
}) {
  const { donde = "", desde = "" } = await searchParams
  const offers = ((await rpc<PublicOffer[]>("offer_public", {})) ?? []).filter(
    (o) =>
      clean(o.locality + " " + o.name).includes(clean(donde)) && (!desde || o.from >= desde),
  )
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-8">
      <header className="grid gap-2 text-center">
        <h1 className="text-3xl font-bold">Fechas Libres</h1>
        <p className="text-neutral-700">
          Precios especiales para fechas puntuales. Consultás directo con el alojamiento.
        </p>
        <Link className="font-semibold underline" href="/ofertas/publicar">
          ¿Tenés un alojamiento? Publicá gratis
        </Link>
      </header>
      <form className="flex flex-wrap gap-2">
        <input
          className="h-11 min-w-0 flex-1 rounded-xl border px-3"
          name="donde"
          aria-label="Zona o localidad"
          placeholder="Zona o localidad"
          defaultValue={donde}
        />
        <input
          className="h-11 rounded-xl border px-3"
          type="date"
          name="desde"
          aria-label="Desde"
          defaultValue={desde}
        />
        <button className="h-11 rounded-xl bg-neutral-900 px-5 font-bold text-white">
          Buscar
        </button>
      </form>
      {!offers.length && (
        <p className="text-center">Todavía no hay ofertas para esa búsqueda.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {offers.map((o) => (
          <article key={o.id} className="grid content-start gap-2 rounded-2xl border p-4">
            {o.photo && (
              <Image
                unoptimized
                src={o.photo}
                alt={o.name}
                width={640}
                height={420}
                className="aspect-3/2 w-full rounded-xl object-cover"
              />
            )}
            <p className="font-semibold">
              {shortDate(o.from)} al {shortDate(o.to)} · {discount(o)}% menos
            </p>
            <h2 className="text-lg font-bold">{o.name}</h2>
            <p className="text-neutral-600">
              {o.locality}
              {o.guests ? " · " + o.guests + " personas" : ""}
            </p>
            <p>
              <s className="text-neutral-500">{money(o.normal)}</s>{" "}
              <strong className="text-xl">{money(o.price)}</strong> por noche
              {o.perPerson && " y por persona"}
            </p>
            {o.terms && <p className="text-sm text-neutral-700">{o.terms}</p>}
            <form action={"/ofertas/consultar/" + o.id} method="post" target="_blank">
              <button className="h-12 w-full rounded-xl bg-neutral-900 font-bold text-white">
                Consultar por WhatsApp
              </button>
            </form>
          </article>
        ))}
      </div>
    </main>
  )
}
