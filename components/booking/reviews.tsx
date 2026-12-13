"use client"
import Image from "next/image"
import { BadgeCheck, Star } from "lucide-react"
import type { Property } from "@/lib/booking"

function Stars({ n, size = 14 }: { n: number; size?: number }) {
  return (
    <span className="flex gap-0.5 text-[#e0a526]" aria-label={n + " de 5 estrellas"}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} fill={i <= Math.round(n) ? "currentColor" : "none"} />
      ))}
    </span>
  )
}
const month = (v: string) =>
  new Date(v + "-15T12:00:00Z").toLocaleDateString("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
const comma = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 })

// Reseñas verificadas de Nos Quedamos y, si el alojamiento lo vinculó, las de Google.
export function Reviews({ p }: { p: Property }) {
  const own = p.reviews && p.reviews.count > 0 ? p.reviews : null
  const google = p.google && (p.google.items.length || p.google.rating) ? p.google : null
  if (!own && !google) return null
  return (
    <section className="mt-10">
      <h2 className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xl">
        Lo que dicen nuestros huéspedes
      </h2>
      {own && (
        <>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Stars n={own.average ?? 0} size={16} />
            <strong className="text-base">{comma(own.average ?? 0)}</strong>
            <span className="text-muted-foreground">
              · {own.count} {own.count === 1 ? "opinión verificada" : "opiniones verificadas"}
            </span>
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {own.items
              .filter((r) => r.body)
              .slice(0, 6)
              .map((r) => (
                <article
                  key={r.id}
                  className="rounded-2xl bg-card p-5 shadow-[0_2px_12px_rgb(0_0_0/0.04)]"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-secondary font-semibold text-primary">
                      {r.author.slice(0, 1)}
                    </span>
                    <div>
                      <strong className="block text-sm">{r.author}</strong>
                      <span className="text-xs text-muted-foreground">
                        Se alojó en {month(r.stay)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3">
                    <Stars n={r.rating} />
                  </div>
                  <p className="mt-2 text-sm leading-6 whitespace-pre-line">{r.body}</p>
                  {r.reply && (
                    <p className="mt-3 border-l-2 border-primary/30 pl-3 text-sm text-muted-foreground">
                      <strong className="block text-foreground">Respuesta de {p.name}</strong>
                      {r.reply}
                    </p>
                  )}
                </article>
              ))}
          </div>
          <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
            <BadgeCheck size={14} /> Solo pueden opinar huéspedes que se alojaron.
          </p>
        </>
      )}
      {google && (
        <div className="mt-8">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">Reseñas de Google</span>
            {google.rating && (
              <>
                <Stars n={google.rating} />
                <strong>{comma(google.rating)}</strong>
                <span className="text-muted-foreground">· {google.count} reseñas</span>
              </>
            )}
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {google.items.slice(0, 4).map((r, i) => (
              <article key={i} className="rounded-2xl border bg-card p-5">
                <div className="flex items-center gap-3">
                  {r.photo ? (
                    <Image
                      unoptimized
                      src={r.photo}
                      alt=""
                      width={40}
                      height={40}
                      referrerPolicy="no-referrer"
                      className="rounded-full"
                    />
                  ) : (
                    <span className="grid size-10 place-items-center rounded-full bg-secondary font-semibold">
                      {r.author.slice(0, 1)}
                    </span>
                  )}
                  <div>
                    {r.authorUrl ? (
                      <a
                        href={r.authorUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-sm font-semibold hover:underline"
                      >
                        {r.author}
                      </a>
                    ) : (
                      <strong className="block text-sm">{r.author}</strong>
                    )}
                    <span className="text-xs text-muted-foreground">{r.when}</span>
                  </div>
                </div>
                <div className="mt-3">
                  <Stars n={r.rating} />
                </div>
                <p className="mt-2 line-clamp-6 text-sm leading-6">{r.text}</p>
              </article>
            ))}
          </div>
          <a
            href={google.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-medium underline"
          >
            Ver todas en Google Maps
          </a>
          <p className="mt-1 text-xs text-muted-foreground">
            Reseñas más relevantes según Google. Contenido provisto por Google.
          </p>
        </div>
      )}
    </section>
  )
}
