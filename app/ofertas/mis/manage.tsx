"use client"
import { useEffect, useState } from "react"
import { discount, money, shortDate } from "../../../supabase/functions/_shared/offer"
import { addDates, read, removeDate } from "../actions"
import { Dates } from "../dates"
import type { Offer } from "../types"

// Imagen vertical para que el alojamiento la suba a sus historias.
function story(offer: Offer, d: Offer["dates"][number]) {
  const canvas = document.createElement("canvas")
  canvas.width = 1080
  canvas.height = 1920
  const c = canvas.getContext("2d")!
  c.fillStyle = "#0B2A33"
  c.fillRect(0, 0, 1080, 1920)
  c.textAlign = "center"
  const line = (text: string, y: number, size: number, color = "#ffffff") => {
    c.fillStyle = color
    c.font = `bold ${size}px sans-serif`
    c.fillText(text, 540, y, 960)
  }
  line("FECHAS LIBRES", 330, 80, "#22D3EE")
  line(offer.name, 560, 84)
  line(offer.locality, 660, 48)
  line(`Del ${shortDate(d.from)} al ${shortDate(d.to)}`, 880, 80)
  line(
    money(d.normal) + (offer.per_person ? " por persona" : " por noche"),
    1050,
    48,
    "#9fb3ba",
  )
  c.fillStyle = "#9fb3ba"
  c.fillRect(340, 1032, 400, 5)
  line(money(d.price), 1220, 150, "#22D3EE")
  line(discount(d) + "% menos", 1340, 64)
  line("Escribime y reservá", 1600, 56)
  line("nosquedamos.com.ar/ofertas", 1780, 40, "#9fb3ba")
  const a = document.createElement("a")
  a.href = canvas.toDataURL("image/jpeg", 0.92)
  a.download = "fechas-libres.jpg"
  a.click()
}

export function Manage() {
  const [token, setToken] = useState(""),
    [offer, setOffer] = useState<Offer | null>(),
    [message, setMessage] = useState(""),
    [round, setRound] = useState(0),
    [busy, setBusy] = useState(false)
  useEffect(() => {
    const key = location.hash.slice(1)
    void read(key)
      .catch(() => null)
      .then((record) => {
        setToken(key)
        setOffer(record)
      })
  }, [])
  if (offer === undefined) return <p className="text-center">Cargando…</p>
  if (!offer) return <p className="text-center">El enlace no está activo.</p>
  return (
    <>
      <p className="text-center font-semibold">{offer.name}</p>
      {!offer.dates.length && <p className="text-center">No tenés fechas publicadas.</p>}
      {offer.dates.map((d) => (
        <article key={d.id} className="grid gap-2 rounded-2xl border p-4">
          <p className="font-semibold">
            {shortDate(d.from)} al {shortDate(d.to)} · {money(d.price)} por noche
            {offer.per_person && " y por persona"}
          </p>
          <p className="text-sm text-neutral-600">
            {d.approved ? `Publicada · ${d.clicks} consultas` : "En revisión"}
          </p>
          <button
            className="h-11 rounded-xl border font-semibold"
            onClick={() => story(offer, d)}
          >
            Descargar imagen para historias
          </button>
          <button
            className="h-11 rounded-xl border font-semibold"
            disabled={busy}
            onClick={() => {
              const range = `${shortDate(d.from)} al ${shortDate(d.to)}`
              if (!confirm(`¿Bajar las fechas del ${range}? Dejan de verse en la web.`)) return
              setBusy(true)
              void removeDate(token, d.id)
                .then((record) => record && setOffer(record))
                .finally(() => setBusy(false))
            }}
          >
            Ya la reservé (bajar)
          </button>
        </article>
      ))}
      <h2 className="text-lg font-bold">Publicar otras fechas</h2>
      <form
        key={round}
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          setBusy(true)
          setMessage("")
          void addDates(token, new FormData(e.currentTarget))
            .then((result) => {
              if (result.record) {
                setOffer(result.record)
                setRound((n) => n + 1)
                setMessage("¡Listo! Las revisamos y quedan publicadas.")
              } else setMessage(result.error ?? "")
            })
            .catch(() => setMessage("No se pudo enviar. Probá de nuevo."))
            .finally(() => setBusy(false))
        }}
      >
        <Dates />
        <button
          disabled={busy}
          className="h-12 rounded-xl bg-neutral-900 font-bold text-white disabled:opacity-60"
        >
          Publicar
        </button>
        <p role="status" className="text-center">
          {message}
        </p>
      </form>
    </>
  )
}
