import Image from "next/image"
import type { Profile } from "@/lib/free-listings"
import { services } from "@/lib/directory"
import { pesos } from "@/lib/money"
export function Details({ p }: { p: Profile }) {
  return (
    <section className="grid min-w-0 gap-3 wrap-anywhere">
      <h2 className="text-2xl font-bold">{p.name}</h2>
      <p>
        {p.locality}, {p.province} · Hasta {p.capacity} personas
      </p>
      <div className="grid grid-cols-2 gap-2">
        {p.photos.map((url) => (
          <Image
            key={url}
            unoptimized
            src={url}
            width={640}
            height={400}
            alt={p.name}
            className="aspect-[1.6] w-full rounded-xl object-cover first:col-span-2"
          />
        ))}
      </div>
      <strong>
        {p.price ? "Desde " + pesos(BigInt(p.price)) + " por noche" : "Consultá la tarifa"}
      </strong>
      <p className="whitespace-pre-line">{p.description}</p>
      <p>
        Entrada {p.arrival} · Salida {p.departure}
      </p>
      <p>
        {[
          p.pets ? "Acepta mascotas" : "No acepta mascotas",
          ...p.amenities.map((k) => services[k]),
        ].join(" · ")}
      </p>
      {(p.map || p.lat) && (
        <a
          className="underline"
          href={
            p.map || "https://maps.google.com/?q=" + encodeURIComponent(p.lat + "," + p.lng)
          }
        >
          Ver ubicación
        </a>
      )}
      <p>La disponibilidad la confirma el dueño.</p>
    </section>
  )
}
export const button =
  "inline-block rounded-full bg-primary px-5 py-3 text-center font-bold text-primary-foreground disabled:opacity-50"
