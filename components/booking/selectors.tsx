import { WatchForm } from "./watch"
import { noAvailability } from "@/lib/availability-watch"
import { shortDate } from "@/lib/booking"
import { Count } from "./feedback"
import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Minus, Plus, X } from "lucide-react"
import { calendar } from "@/app/(public)/[slug]/actions"
import { Button } from "@/components/ui/button"
import { localDate, nights } from "@/lib/dates"
import type { StayRequest, Property } from "@/lib/booking"
import { pesos } from "@/lib/money"

export function Modal({
  children,
  onClose,
  title,
}: {
  children: React.ReactNode
  onClose: () => void
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
      className="m-auto w-[min(94vw,32rem)] rounded-lg bg-card text-foreground backdrop:bg-black/50"
    >
      <div className="relative p-4 sm:p-6">
        <button
          type="button"
          aria-label="Cerrar"
          className="absolute top-2 right-2 rounded-full p-2 hover:bg-secondary"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

export function GuestCounter({
  request,
  property,
  update,
}: {
  request: StayRequest
  property: Property
  update: (value: StayRequest) => void
}) {
  const rows = [
    ["adults", "Adultos", "Desde 13 años", 1],
    ["children", "Niños", "De 3 a 12 años", 0],
    ["babies", "Bebés", "Menores de 3 años", 0],
    ["pets", "Mascotas", property.pets || "No admitidas", 0],
  ] as const
  return (
    <div className="divide-y">
      {rows.map(([key, title, note, min]) => (
        <div key={key} className="flex items-center justify-between gap-3 py-4">
          <div>
            {title}
            <p className="text-xs text-muted-foreground">{note}</p>
          </div>
          <div className="flex items-center gap-3">
            {[-1, 1].map((delta) => (
              <span key={delta} className="contents">
                {delta === 1 && request[key]}
                <button
                  className="rounded-full border p-2 text-primary disabled:opacity-30"
                  aria-label={(delta > 0 ? "Sumar " : "Restar ") + title}
                  disabled={
                    delta < 0
                      ? request[key] <= min
                      : key === "pets" && request.pets >= property.maxPets
                  }
                  onClick={() => update({ ...request, [key]: request[key] + delta })}
                >
                  {delta > 0 ? <Plus size={17} /> : <Minus size={17} />}
                </button>
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export type Tab = "Llegada" | "Salida" | "Huéspedes"
export function DateRangeModal({
  watches,
  initial,
  property,
  request,
  onClose,
  apply,
  busy,
  error,
  unit,
  clear,
  explore,
}: {
  watches?: boolean
  busy: boolean
  error: string
  unit?: string
  clear: () => void
  initial: Tab
  property: Property
  request: StayRequest
  onClose: () => void
  apply: (request: StayRequest) => void
  explore: boolean
}) {
  const [tab, setTab] = useState(initial)
  const [draft, update] = useState(request)
  const [advance, queue] = useState(false)
  const ready = !!draft.checkOut
  const search = ready && (!!request.checkOut || tab === "Huéspedes")
  useEffect(() => {
    if (!advance) return
    const timer = setTimeout(() => {
      queue(false)
      setTab("Huéspedes")
    }, 350)
    return () => clearTimeout(timer)
  }, [advance])
  const first = property.earliest.slice(0, 7) + "-01"
  const [month, setMonth] = useState(
    ((initial === "Salida" && request.checkOut) || request.checkIn || first).slice(0, 7) +
      "-01",
  )
  const [days, setDays] = useState<{
    key: string
    data: Awaited<ReturnType<typeof calendar>> | null
  }>()
  const start = tab === "Salida" ? draft.checkIn : null
  const key = month + start
  useEffect(() => {
    if (tab === "Huéspedes") return
    let active = true
    calendar(property.id, month, start)
      .then((data) => {
        if (active) setDays({ key, data })
      })
      .catch(() => {
        if (active) setDays({ key, data: null })
      })
    return () => {
      active = false
    }
  }, [month, start, property.id, key, tab])
  const date = new Date(month + "T12:00:00Z")
  const move = (delta: number) =>
    new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + delta, 1))
      .toISOString()
      .slice(0, 10)
  const count = nights(month, move(1))
  const stay = draft.checkOut ? nights(draft.checkIn, draft.checkOut) : 0
  const [dateError, invalid] = useState(false)
  const tabClass = "py-3 border-b-2 text-sm"
  return (
    <Modal title="Elegí tu estadía" onClose={onClose}>
      <fieldset disabled={busy} className="min-w-0">
        {unit && <p className="pr-10 font-semibold">{unit}</p>}
        <p className="pr-8 text-sm" aria-live="polite">
          {draft.checkIn ? shortDate(draft.checkIn) : "Llegada"} →{" "}
          {ready ? shortDate(draft.checkOut) : "Salida"}
        </p>
        <div className="flex gap-3 border-b pr-5">
          {(["Llegada", "Salida", "Huéspedes"] as const).map((name) => (
            <button
              className={
                tabClass +
                (tab === name
                  ? " border-primary font-semibold text-primary"
                  : " border-transparent")
              }
              key={name}
              aria-pressed={name === tab}
              disabled={
                (name === "Salida" && !draft.checkIn) || (name === "Huéspedes" && !ready)
              }
              onClick={() => {
                queue(false)
                clear()
                setTab(name)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <h2 className="my-4 text-xl">
          {tab === "Llegada"
            ? "¿Qué día llegás?"
            : tab === "Salida"
              ? "¿Qué día te vas?"
              : "¿Quiénes viajan?"}
        </h2>
        {tab === "Huéspedes" ? (
          <GuestCounter
            property={property}
            request={draft}
            update={(v) => {
              clear()
              update(v)
            }}
          />
        ) : (
          <>
            <div className="mb-3 flex justify-between items-center text-sm">
              <button
                aria-label="Mes anterior"
                className="disabled:opacity-25 p-2"
                disabled={month <= first}
                onClick={() => setMonth(move(-1))}
              >
                <ChevronLeft />
              </button>
              <span className="first-letter:uppercase">
                {date.toLocaleString("es-AR", {
                  month: "long",
                  year: "numeric",
                  timeZone: "UTC",
                })}
              </span>
              <button
                className="p-2"
                aria-label="Mes siguiente"
                onClick={() => setMonth(move(1))}
              >
                <ChevronRight />
              </button>
            </div>
            <div className="grid grid-cols-7 text-center text-sm gap-y-1">
              {"LMXJVSD".split("").map((d) => (
                <span className="text-muted-foreground" key={d}>
                  {d}
                </span>
              ))}
              {Array.from({ length: count }, (_, i) => {
                const d = month.slice(0, 8) + String(i + 1).padStart(2, "0")
                const price = days?.key === key && days.data?.prices[d]
                const promo = price && days?.data?.offers[d]
                const selected = d === draft.checkIn || d === draft.checkOut
                const inRange = stay > 0 && d >= draft.checkIn && d <= draft.checkOut
                return (
                  <button
                    key={d}
                    style={
                      i === 0
                        ? { gridColumnStart: ((date.getUTCDay() + 6) % 7) + 1 }
                        : undefined
                    }
                    aria-label={d}
                    aria-describedby={promo ? "promo-calendar" : undefined}
                    title={price ? pesos(BigInt(price)) : undefined}
                    className={
                      "relative min-h-11 rounded-lg enabled:hover:bg-secondary enabled:hover:text-primary " +
                      (inRange ? "stay-range " : "") +
                      (selected
                        ? "bg-primary text-primary-foreground"
                        : inRange
                          ? "bg-secondary"
                          : "disabled:text-stone-300")
                    }
                    disabled={!price}
                    onClick={() => {
                      clear()
                      void import("./interactions").then((m) => m.tap()).catch(() => {})
                      if (tab === "Llegada") {
                        update({ ...draft, checkIn: d, checkOut: "" })
                        setTab("Salida")
                      } else {
                        update({ ...draft, checkOut: d })
                        queue(true)
                      }
                    }}
                  >
                    {promo && (
                      <span
                        aria-hidden
                        className="absolute top-0.5 right-1 size-1.5 rounded-full bg-current"
                      />
                    )}
                    {i + 1}
                    {explore && price && tab === "Llegada" && (
                      <span className="block text-[9px] sm:text-xs">
                        {pesos(BigInt(price)).replace(" ", "")}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
            {!!property.offers?.length && (
              <p id="promo-calendar" className="mt-2 text-xs font-medium">
                ●{" "}
                {tab === "Llegada"
                  ? "Llegadas con posible promo. Elegí la salida para verificarla."
                  : "Salidas con promo para tu llegada."}
              </p>
            )}
            <p className="my-3 text-xs text-muted-foreground" role="status">
              {days?.key !== key
                ? "Consultando disponibilidad…"
                : !days.data
                  ? "No pudimos consultar el calendario."
                  : explore && tab === "Llegada"
                    ? "Precio desde por unidad y noche."
                    : "En gris, fechas no disponibles."}
            </p>
          </>
        )}
        {watches && tab !== "Huéspedes" && (
          <details className="my-3 text-sm">
            <summary className="cursor-pointer underline">¿Tus fechas están en gris?</summary>
            <p className="my-2">
              Ingresalas para consultar por tu grupo y pedir un aviso si no hay lugar.
            </p>
            <form
              className="grid grid-cols-2 gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const checkIn = String(f.get("arrival")),
                  checkOut = String(f.get("departure"))
                if (checkOut <= checkIn || nights(checkIn, checkOut) > 366)
                  return invalid(true)
                invalid(false)
                clear()
                update({ ...draft, checkIn, checkOut })
                setTab("Huéspedes")
              }}
            >
              <label className="min-w-0">
                Desde
                <input
                  className="block w-full min-w-0 rounded-lg border p-1"
                  name="arrival"
                  type="date"
                  required
                  min={property.earliest}
                  defaultValue={draft.checkIn}
                />
              </label>
              <label className="min-w-0">
                Hasta
                <input
                  className="block w-full min-w-0 rounded-lg border p-1"
                  name="departure"
                  type="date"
                  required
                  min={property.earliest}
                />
              </label>
              {dateError && (
                <p className="col-span-2" role="alert">
                  Elegí una salida posterior a la llegada, hasta 366 noches.
                </p>
              )}
              <Button className="col-span-2" type="submit">
                Elegir huéspedes
              </Button>
            </form>
          </details>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {watches && error === noAvailability && draft.checkIn > localDate(new Date()) && (
          <WatchForm stay={draft} />
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-sm">
          <button
            className="underline"
            onClick={() => {
              queue(false)
              clear()
              update({ ...draft, checkIn: "", checkOut: "" })
              setTab("Llegada")
            }}
          >
            Borrar
          </button>
          {draft.checkOut && (
            <span>
              <Count value={stay} /> {stay === 1 ? "noche" : "noches"}
            </span>
          )}
          <Button
            disabled={busy || !draft.checkIn || (tab === "Salida" && !ready)}
            onClick={() => {
              queue(false)
              if (search) apply(draft)
              else setTab(ready ? "Huéspedes" : "Salida")
            }}
          >
            {busy ? "Buscando…" : search ? "Ver disponibilidad" : "Continuar"}
          </Button>
        </div>
      </fieldset>
    </Modal>
  )
}
