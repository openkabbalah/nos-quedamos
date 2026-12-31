"use client"
import { useCallback, useEffect, useState } from "react"
import {
  claimOffer,
  loadLoose,
  loadOffers,
  publishOffer,
  removeOffer,
  type LooseOffer,
  type PanelOffers,
} from "@/app/(panel)/panel/offers"
import { addDays, gap, pick } from "@/lib/offer-calendar"
import { discount, money } from "@/supabase/functions/_shared/offer"
import { dateRange } from "@/lib/offers"
import { Help, WithHelp } from "./help"

const chip = "h-11 rounded-full border-2 px-4 text-sm font-bold "
const primary = "h-13 rounded-full bg-[#22D3EE] px-5 py-3 font-extrabold text-[#0B2A33]"
const none = { from: "", to: "" }

export function Offers({ p }: { p: string }) {
  const [data, setData] = useState<PanelOffers>()
  const [loose, setLoose] = useState<LooseOffer[]>([])
  const [claimUnit, setClaimUnit] = useState("")
  const [form, setForm] = useState(false)
  const [type, setType] = useState("")
  const [month, setMonth] = useState("")
  const [range, setRange] = useState(none)
  const [off, setOff] = useState(20)
  const [normal, setNormal] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(
    () =>
      Promise.all([loadOffers(p), loadLoose(p)])
        .then(([offers, found]) => {
          setData(offers)
          setLoose(found)
        })
        .catch(() => setError("No se pudieron leer las ofertas.")),
    [p],
  )
  useEffect(() => {
    refresh()
  }, [refresh])

  if (!data) return <p className="p-4">{error || "Cargando…"}</p>
  const unit = data.types.find((t) => t.id === type) ?? data.types[0]
  if (!unit) return <p className="p-4">Primero cargá tus unidades en Ajustes.</p>
  const taken = new Set(unit.busy)
  const shown = month || data.today.slice(0, 7)
  const first = shown + "-01"
  const blank = (new Date(first + "T12:00:00Z").getUTCDay() + 6) % 7
  const days = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((d) =>
    d.startsWith(shown),
  )
  const base = Number(normal || unit.price || 0)
  const price = Math.round((base * (100 - off)) / 100)
  const nights = range.to ? (Date.parse(range.to) - Date.parse(range.from)) / 86_400_000 : 0
  const free = gap(data.today, taken)
  const move = (n: number) => setMonth(addDays(first, n > 0 ? 32 : -1).slice(0, 7))
  const open = (initial = none) => {
    setRange(initial)
    setMonth(initial.from.slice(0, 7))
    setError("")
    setForm(true)
  }

  async function publish() {
    setBusy(true)
    setError("")
    const failed = await publishOffer(p, unit!.id, { ...range, normal: base, price }).catch(
      () => "No se pudo publicar. Volvé a intentar.",
    )
    if (failed) setError(failed)
    else {
      await refresh()
      setForm(false)
    }
    setBusy(false)
  }

  async function share(id: string) {
    const url = location.origin + "/ofertas/" + id
    if (navigator.share) await navigator.share({ url }).catch(() => {})
    else await navigator.clipboard.writeText(url).then(() => setError("Enlace copiado."))
  }

  return (
    <div className="mx-auto grid max-w-md gap-3">
      <p className="text-sm text-muted-foreground">
        Llená tus fechas libres. Se publican en nosquedamos.com.ar/ofertas y el viajero te
        escribe por WhatsApp.
      </p>
      {!form && (
        <>
          <button type="button" className={primary} onClick={() => open()}>
            + Nueva oferta
          </button>
          {free && (
            <div className="grid gap-2 rounded-2xl bg-[#E0F9FD] p-4">
              <p className="text-xs font-extrabold text-link">TENÉS DÍAS SIN RESERVAS</p>
              <p>
                {unit.name}: del {dateRange(free)}.
              </p>
              <button
                type="button"
                className={chip + "border-[#0E7490]"}
                onClick={() => open(free)}
              >
                Ofrecer con descuento
              </button>
            </div>
          )}
          {loose.map((o) => (
            <div key={o.id} className="grid gap-2 rounded-2xl border-2 border-[#22D3EE] p-4">
              <p className="font-bold">Encontramos una oferta tuya: {o.name}</p>
              {o.dates.map((d) => (
                <p key={d.from} className="text-sm">
                  {dateRange(d)} · {money(d.price)} la noche
                </p>
              ))}
              {o.pending ? (
                <p className="text-sm">Pedido enviado. Te la sumamos apenas la revisemos.</p>
              ) : (
                <>
                  {data.types.length > 1 && (
                    <select
                      aria-label="¿A qué unidad corresponde?"
                      className="rounded-xl border p-3"
                      value={claimUnit || unit.id}
                      onChange={(e) => setClaimUnit(e.target.value)}
                    >
                      {data.types.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    className={chip + "border-[#0E7490]"}
                    onClick={() =>
                      claimOffer(p, o.id, claimUnit || unit.id)
                        .then(refresh)
                        .catch(() => setError("No se pudo enviar el pedido."))
                    }
                  >
                    Sumarla a mi sistema
                  </button>
                </>
              )}
            </div>
          ))}
          <h2 className="font-semibold">Tus ofertas</h2>
          {!data.offers.length && <p className="text-sm">Todavía no publicaste ninguna.</p>}
          {data.offers.map((o) => (
            <article key={o.id} className="grid gap-2 rounded-2xl border bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <strong>{dateRange(o)}</strong>
                <span className="rounded-lg bg-[#B8F1FA] px-2 py-1 text-xs font-extrabold text-[#0B2A33]">
                  {o.booked ? "Reservada" : "Publicada"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                {o.unit} · {discount(o)}% OFF · <s>{money(o.normal)}</s>{" "}
                <strong className="text-foreground">{money(o.price)}</strong> la noche
              </p>
              {o.booked && <p className="text-sm">Se ocultó sola de la página.</p>}
              <div className="flex gap-4 text-sm font-bold text-link">
                {!o.booked && (
                  <>
                    <a className="py-2" href={"/ofertas/" + o.offer} target="_blank">
                      Ver publicada
                    </a>
                    <button type="button" className="py-2" onClick={() => share(o.offer)}>
                      Compartir
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="py-2"
                  onClick={() => removeOffer(p, o.id).then(refresh)}
                >
                  Bajar
                </button>
              </div>
            </article>
          ))}
          {error && <p role="status">{error}</p>}
        </>
      )}
      {form && (
        <div className="grid gap-3 rounded-2xl border-2 border-[#22D3EE] bg-white p-4">
          {data.types.length > 1 && (
            <select
              className="rounded-xl border p-3"
              aria-label="Unidad"
              value={unit.id}
              onChange={(e) => {
                setType(e.target.value)
                setRange(none)
                setNormal("")
              }}
            >
              {data.types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <p className="text-sm font-bold">Tocá la entrada y después la salida</p>
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Mes anterior"
              className="size-11 text-xl disabled:opacity-30"
              disabled={shown <= data.today.slice(0, 7)}
              onClick={() => move(-1)}
            >
              ‹
            </button>
            <strong className="inline-block first-letter:uppercase">
              {new Date(first + "T12:00:00Z").toLocaleDateString("es-AR", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </strong>
            <button
              type="button"
              aria-label="Mes siguiente"
              className="size-11 text-xl"
              onClick={() => move(1)}
            >
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
              <span key={i} className="text-center text-xs">
                {d}
              </span>
            ))}
            {Array.from({ length: blank }, (_, i) => (
              <span key={"b" + i} />
            ))}
            {days.map((d) => {
              const on = d === range.from || (d > range.from && d <= range.to)
              const departure = range.from && !range.to && d > range.from
              return (
                <button
                  key={d}
                  type="button"
                  aria-label={d}
                  aria-pressed={on}
                  disabled={d < data.today || (taken.has(d) && !departure)}
                  onClick={() => setRange(pick(range, d, taken))}
                  className={
                    "h-11 rounded-lg text-sm " +
                    (on
                      ? "bg-[#22D3EE] font-extrabold text-[#0B2A33]"
                      : "border disabled:line-through disabled:opacity-40")
                  }
                >
                  {Number(d.slice(8))}
                </button>
              )
            })}
          </div>
          <WithHelp topic="offers.price">
            <label className="grid gap-1 text-sm font-bold">
              Precio normal por noche
              <input
                className="rounded-xl border p-3 text-base font-normal"
                inputMode="numeric"
                value={normal || unit.price || ""}
                onChange={(e) => setNormal(e.target.value.replace(/\D/g, ""))}
              />
            </label>
          </WithHelp>
          <p className="flex items-center gap-2 text-sm font-bold">
            ¿Cuánto descuento? <Help topic="offers.discount" />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {[10, 20, 30].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={off === n}
                className={chip + (off === n ? "border-[#0E7490] bg-[#E0F9FD]" : "")}
                onClick={() => setOff(n)}
              >
                {n}%
              </button>
            ))}
            <label className="flex items-center gap-1 text-sm">
              Otro
              <input
                aria-label="Otro descuento"
                className="w-16 rounded-xl border p-2 text-base"
                inputMode="numeric"
                value={off}
                onChange={(e) =>
                  setOff(Math.min(90, Number(e.target.value.replace(/\D/g, ""))))
                }
              />
              %
            </label>
          </div>
          {base > 0 && (
            <p>
              <s>{money(base)}</s> <strong className="text-2xl">{money(price)}</strong> la
              noche
              {nights > 0 &&
                `. ${dateRange(range)}: el viajero ahorra ${money((base - price) * nights)}.`}
            </p>
          )}
          {error && (
            <p role="alert" className="font-bold text-red-700">
              {error}
            </p>
          )}
          <button
            type="button"
            className={primary + " disabled:opacity-40"}
            disabled={busy || !nights || !base || !off}
            onClick={publish}
          >
            {busy ? "Publicando…" : "Publicar oferta"}
          </button>
          <button
            type="button"
            className="py-2 text-sm underline"
            onClick={() => setForm(false)}
          >
            Cancelar
          </button>
          <p className="text-center text-xs text-muted-foreground">
            Fotos, ubicación y WhatsApp se toman de tu alojamiento.
          </p>
        </div>
      )}
    </div>
  )
}
