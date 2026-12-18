"use client"

import { useId, useRef, useState } from "react"
import { Copy, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  calendarLinkError,
  shortCalendarLink,
  sources,
  type Feed,
  type PlanData,
} from "@/lib/plan"
import { dateLabel } from "@/lib/panel"
import { useSource } from "./source"

function status(feed: Feed) {
  if (!feed.synced) return "Todavía no se sincronizó"
  const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(feed.synced)) / 60000))
  return (
    "Sincronizado hace " +
    (minutes < 60 ? minutes + " min" : Math.floor(minutes / 60) + " h") +
    " · " +
    feed.events +
    (feed.events === 1 ? " evento" : " eventos")
  )
}

type Props = {
  p: string
  unit: PlanData["units"][number]
  feeds: Feed[]
  busy: boolean
  lock: (value: boolean) => void
  setPlan: (plan: PlanData) => void
}

export function UnitCalendars({ p, unit, feeds, busy, lock, setPlan }: Props) {
  const { updatePlan, syncNow } = useSource()
  const id = useId()
  const [expanded, toggle] = useState(false)
  const [message, notify] = useState("")
  const [invalid, setInvalid] = useState("")
  const notice = useRef<HTMLParagraphElement>(null)
  const missing = (["airbnb", "booking"] as const).filter(
    (source) => !feeds.some((f) => f.source === source),
  )
  const open = !feeds.length || expanded

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      notify("Enlace copiado.")
    } catch {
      notify("No pudimos copiar el enlace. Revisá los permisos del navegador.")
    }
  }

  async function run(action: () => Promise<string>) {
    lock(true)
    notify("Procesando…")
    try {
      notify(await action())
    } catch {
      notify("Se interrumpió la conexión. Revisá el estado del calendario y volvé a intentar.")
    } finally {
      lock(false)
      notice.current?.focus()
    }
  }

  async function sync(added?: Feed) {
    const result = await syncNow(p, unit.id)
    if (typeof result === "string") return (added ? "Enlace guardado. " : "") + result
    setPlan(result)
    const current = result.feeds.filter((f) => f.unit === unit.id)
    if (!added)
      return current.some((f) => f.error)
        ? "Revisá los calendarios con errores."
        : "Calendarios actualizados."
    const feed = current.find((f) => f.id === added.id)
    if (!feed?.synced || feed.error)
      return "Enlace guardado. No pudimos importar el calendario."
    return feed.events === 1
      ? "Calendario conectado. Se importó 1 evento."
      : "Calendario conectado. Se importaron " + feed.events + " eventos."
  }

  return (
    <section aria-label={"Calendarios de " + unit.name} className="space-y-3 py-5 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto text-base font-semibold">{unit.name}</h3>
        {!!feeds.length && (
          <button className="control" disabled={busy} onClick={() => run(() => sync())}>
            <RefreshCw size={16} /> Sincronizar ahora
          </button>
        )}
      </div>
      <button
        className="control text-xs"
        onClick={() => copy(location.origin + "/ical/" + unit.token + ".ics")}
      >
        <Copy size={15} /> Copiar enlace para Airbnb/Booking
      </button>
      <p role="status" ref={notice} tabIndex={-1} className="font-medium empty:sr-only">
        {message}
      </p>
      {!feeds.length && <p>Sin calendario conectado</p>}
      {feeds.map((f) => (
        <div key={f.id} className="space-y-2 rounded-xl border p-3">
          <strong>{sources[f.source]}</strong>
          <p className="break-all font-mono text-xs">{shortCalendarLink(f.url)}</p>
          <p className="text-muted-foreground">{status(f)}</p>
          {f.error && (
            <p className="text-destructive">
              {f.error.includes("calendario válido")
                ? "No recibimos un calendario .ics válido. Revisá el enlace de exportación y volvé a sincronizar."
                : "No recibimos respuesta. Volvé a sincronizar en unos minutos."}
            </p>
          )}
          {f.conflicts.map(({ start, end }, i) => (
            <p key={i} className="rounded-lg bg-secondary p-3">
              En {unit.name} hay fechas superpuestas del{" "}
              {dateLabel(start, { dateStyle: "medium" })} al{" "}
              {dateLabel(end, { dateStyle: "medium" })}.{" "}
              <a
                className="font-semibold underline"
                href={"/panel?" + new URLSearchParams({ p, unidad: unit.id, fecha: start })}
              >
                Revisar en el calendario
              </a>
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            <button className="control" onClick={() => copy(f.url)}>
              <Copy size={15} />
              Copiar enlace
            </button>
            <button
              className="control"
              disabled={busy}
              onClick={() => {
                if (
                  !confirm(
                    "¿Desconectar " +
                      sources[f.source] +
                      " de " +
                      unit.name +
                      "? Se quitarán las fechas importadas de este calendario.",
                  )
                )
                  return
                void run(async () => {
                  const result = await updatePlan(p, "feed_remove", { id: f.id })
                  if (typeof result === "string") return result
                  setPlan(result)
                  toggle(false)
                  setInvalid("")
                  return "Calendario desconectado."
                })
              }}
            >
              Desconectar
            </button>
          </div>
        </div>
      ))}
      {!!missing.length && (
        <>
          {!!feeds.length && (
            <button
              className="control"
              aria-expanded={open}
              aria-controls={id}
              disabled={busy}
              onClick={() => toggle(!open)}
            >
              Conectar otro calendario
            </button>
          )}
          <form
            hidden={!open}
            id={id}
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              const form = e.currentTarget
              const data = new FormData(form)
              const url = String(data.get("url")).trim()
              const source = String(data.get("source"))
              const error = calendarLinkError(url)
              if (error) {
                setInvalid(error)
                form.querySelector("input")?.focus()
                return
              }
              void run(async () => {
                const result = await updatePlan(p, "feed_add", { unit: unit.id, source, url })
                if (typeof result === "string") return result
                const added = result.feeds.find(
                  (f) => f.unit === unit.id && f.url === url && f.source === source,
                )
                form.reset()
                toggle(false)
                setPlan(result)
                return added ? sync(added) : "No pudimos verificar la conexión."
              })
            }}
          >
            <div className="grid items-end gap-2 sm:grid-cols-[150px_minmax(0,1fr)_auto]">
              <label className="grid gap-1">
                Plataforma
                <select name="source" disabled={busy}>
                  {missing.map((k) => (
                    <option key={k} value={k}>
                      {sources[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1">
                Enlace iCal (.ics)
                <input
                  className="min-w-0"
                  name="url"
                  required
                  type="url"
                  autoComplete="off"
                  disabled={busy}
                  placeholder="https://…"
                  aria-invalid={!!invalid}
                  aria-describedby={invalid ? id + "-error" : undefined}
                  onChange={() => setInvalid("")}
                />
              </label>
              <Button type="submit" disabled={busy}>
                Conectar
              </Button>
            </div>
            {invalid && (
              <p role="alert" id={id + "-error"} className="mt-2 text-destructive">
                {invalid}
              </p>
            )}
          </form>
        </>
      )}
    </section>
  )
}
