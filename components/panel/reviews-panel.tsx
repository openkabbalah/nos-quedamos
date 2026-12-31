"use client"
import { useEffect, useState } from "react"
import { Check, Copy, Lock, MapPin, Search, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { ReviewsData } from "@/lib/plan"
import type { PlaceMatch } from "@/lib/google"
import { useSource } from "./source"
import { Help } from "./help"

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5 text-rating" aria-label={n + " de 5"}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={14} fill={i <= Math.round(n) ? "currentColor" : "none"} />
      ))}
    </span>
  )
}

export function ReviewsPanel({ p }: { p: string }) {
  const { loadReviews, updateReviews, findPlaces } = useSource()
  const [data, set] = useState<ReviewsData>()
  const [message, notify] = useState("")
  const [busy, lock] = useState(false)
  const [matches, setMatches] = useState<PlaceMatch[]>()
  const [copied, copy] = useState(false)
  useEffect(() => {
    let ok = true
    loadReviews(p)
      .then((v) => ok && set(v))
      .catch(() => notify("No pudimos leer las reseñas."))
    return () => {
      ok = false
    }
  }, [p, loadReviews])
  if (!data) return <p>{message || "Cargando reseñas…"}</p>
  async function run(action: () => Promise<ReviewsData | string>, ok: string) {
    lock(true)
    notify("")
    try {
      const r = await action()
      if (typeof r === "string") notify(r)
      else {
        set(r)
        notify(ok)
      }
    } catch {
      notify("No se pudo completar. Revisá la conexión.")
    } finally {
      lock(false)
    }
  }
  const count = data.items.length
  return (
    <div className="space-y-5">
      {message && (
        <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
          {message}
        </p>
      )}
      <section className="sheet space-y-3">
        <h2>Reseñas de tus huéspedes</h2>
        {count ? (
          <p className="flex flex-wrap items-center gap-2">
            <Stars n={data.average ?? 0} />
            <strong>{(data.average ?? 0).toLocaleString("es-AR")}</strong>
            <span className="text-sm text-muted-foreground">
              · {count} {count === 1 ? "opinión" : "opiniones"}
            </span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Todavía no hay reseñas. Aparecen cuando tus huéspedes responden después de su
            salida.
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          El día después de la salida le pedimos su opinión a cada huésped. Solo opinan quienes
          se alojaron. Podés responder, pero no borrar: eso es lo que las hace creíbles.
        </p>
        {!data.pro && (
          <div className="flex items-start gap-3 rounded-lg bg-secondary/70 p-4 text-sm">
            <Lock size={18} className="mt-0.5 shrink-0 text-link" />
            <div>
              <strong>Incluido en Pro.</strong> Mostrá las reseñas en tu página, sumá las de
              Google y respondé a cada huésped. Pedilo desde Plan.
            </div>
          </div>
        )}
      </section>

      {data.pro && (
        <section className="sheet space-y-3">
          <h2 className="flex items-center gap-2">
            Google <Help topic="reviews.google" />
          </h2>
          {data.place ? (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="flex items-center gap-2">
                <Check size={16} className="text-link" /> Vinculado con{" "}
                <strong>{data.placeName ?? "tu perfil"}</strong>. Tus reseñas de Google se
                muestran en tu página.
              </span>
              <button
                className="control"
                disabled={busy}
                onClick={() =>
                  run(
                    () => updateReviews(p, "google", { place: "", name: "" }),
                    "Desvinculado de Google.",
                  )
                }
              >
                Desvincular
              </button>
            </div>
          ) : (
            <form
              className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
              onSubmit={(e) => {
                e.preventDefault()
                const q = String(new FormData(e.currentTarget).get("q") ?? "")
                lock(true)
                notify("")
                void findPlaces(p, q)
                  .then((r) => (typeof r === "string" ? notify(r) : setMatches(r)))
                  .catch(() => notify("No se pudo buscar."))
                  .finally(() => lock(false))
              }}
            >
              <input
                name="q"
                required
                placeholder="Buscá tu alojamiento en Google: nombre y localidad"
              />
              <Button type="submit" disabled={busy}>
                <Search /> Buscar
              </Button>
            </form>
          )}
          {!data.place && matches && (
            <div className="divide-y rounded-lg border">
              {!matches.length && <p className="p-3 text-sm">No encontramos resultados.</p>}
              {matches.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
                  <MapPin size={16} className="text-link" />
                  <div className="min-w-0 flex-1">
                    <strong>{m.name}</strong>
                    <p className="text-muted-foreground">
                      {m.address}
                      {m.rating ? " · " + m.rating + " ★ (" + m.count + ")" : ""}
                    </p>
                  </div>
                  <button
                    className="control"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => updateReviews(p, "google", { place: m.id, name: m.name }),
                        "Listo, tus reseñas de Google ya se ven en tu página.",
                      )
                    }
                  >
                    Es este
                  </button>
                </div>
              ))}
            </div>
          )}
          {data.reviewUrl && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">
                Enlace directo para que te dejen una reseña en Google:
              </span>
              <button
                className="control text-xs"
                onClick={() => {
                  void navigator.clipboard?.writeText(data.reviewUrl!)
                  copy(true)
                }}
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? "Copiado" : "Copiar enlace"}
              </button>
            </div>
          )}
        </section>
      )}

      {data.items.map((r) => (
        <article key={r.id} className="sheet space-y-2 text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <strong>{r.author}</strong>
            <Stars n={r.rating} />
            <span className="text-muted-foreground">
              · estadía del {new Date(r.stay + "T12:00:00Z").toLocaleDateString("es-AR")}
            </span>
          </div>
          {r.body ? <p className="whitespace-pre-line">{r.body}</p> : <p>Sin comentario.</p>}
          {data.pro && (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault()
                const reply = String(new FormData(e.currentTarget).get("reply") ?? "")
                void run(
                  () => updateReviews(p, "reply", { id: r.id, reply }),
                  "Respuesta publicada.",
                )
              }}
            >
              <textarea
                name="reply"
                rows={2}
                maxLength={1500}
                defaultValue={r.reply ?? ""}
                placeholder="Respondé con nombre propio: los futuros huéspedes lo leen."
              />
              <Button type="submit" variant="outline" disabled={busy}>
                {r.reply ? "Actualizar respuesta" : "Responder"}
              </Button>
            </form>
          )}
        </article>
      ))}
    </div>
  )
}
