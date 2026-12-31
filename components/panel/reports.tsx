import { Help, WithHelp } from "./help"
import { GuestImport } from "./guest-import"
import { useState, useEffect } from "react"
import { Download, ChevronRight } from "lucide-react"
import { GuestForm } from "./guest-form"
import { guestMatches } from "@/lib/guests"
import { useSource } from "./source"
import { active, channels, states, shift, dateLabel, money, type Unit } from "@/lib/panel"
import {
  clients,
  metrics,
  download,
  previous,
  type Reservation,
  type Report,
} from "@/lib/reports"
import { pesos } from "@/lib/money"
import { Dialog } from "./modals"
import { Button } from "@/components/ui/button"

type View = { report: Report; units: Unit[]; open: (id: string) => void; today: string }
const unitNames = (b: Reservation, units: Unit[]) =>
  b.units.map((u) => units.find((x) => x.id === u.id)?.name).join(", ")
const matches = (q: string, ...values: (string | null)[]) =>
  values.join(" ").toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())
function List({ rows, open, units }: { rows: Reservation[] } & Pick<View, "open" | "units">) {
  return (
    <div className="divide-y rounded-xl border bg-white">
      {!rows.length && (
        <p className="p-5 text-sm text-muted-foreground">
          Todavía no hay reservas para mostrar. Cargá una con el botón Nueva o compartí el
          enlace de tu página.
        </p>
      )}
      {rows.map((b) => (
        <button
          key={b.id}
          className="grid w-full grid-cols-2 items-center gap-3 p-4 text-left text-sm hover:bg-secondary md:grid-cols-[2fr_2fr_1fr_1fr_auto]"
          onClick={() => open(b.id)}
        >
          <span className="break-words">
            <strong>{b.name}</strong>
            <small className="block text-muted-foreground">
              {b.code} · {channels[b.channel] ?? b.channel}
            </small>
          </span>
          <span>
            {dateLabel(b.start)} – {dateLabel(b.end)} · {b.end.slice(0, 4)}
            <small className="block">{unitNames(b, units)}</small>
          </span>
          <span className="w-fit rounded-lg bg-secondary px-2 py-1 text-xs text-link">
            {b.verify && active(b) ? "Por verificar" : states[b.status]}
          </span>
          <span>
            {money(b.total)}
            <small className="block text-muted-foreground">
              {BigInt(b.paid) >= BigInt(b.total) ? "Pagada" : "Cobrado " + money(b.paid)}
            </small>
          </span>
          <ChevronRight size={16} className="hidden md:block" />
        </button>
      ))}
    </div>
  )
}
function UnitPicker({ units, set }: { units: Unit[]; set: (s: string) => void }) {
  return (
    <label>
      Unidad
      <select onChange={(e) => set(e.target.value)}>
        <option value="">Todas</option>
        {units.map((u) => (
          <option key={u.id} value={u.id}>
            {u.name}
          </option>
        ))}
      </select>
    </label>
  )
}
function Reservations({ report, today, units, open }: View) {
  const [tab, choose] = useState("Todas"),
    [q, search] = useState(""),
    [unit, set] = useState("")
  const [status, state] = useState(""),
    [channel, source] = useState(""),
    [payment, pay] = useState(""),
    [start, from] = useState(""),
    [end, to] = useState("")
  const tabs: Record<string, (b: Reservation) => boolean> = {
    Todas: () => true,
    "Por verificar": (b) => b.status === "pending" || (active(b) && b.verify),
    Próximas: (b) => b.start >= today && active(b) && b.status !== "in_house",
    "En casa": (b) => b.status === "in_house",
    Pasadas: (b) => b.status === "completed" || (active(b) && b.end <= today),
    Canceladas: (b) => b.status === "cancelled",
  }
  const rows = report.rows.filter(
    (b) =>
      tabs[tab](b) &&
      matches(q, b.name, b.code) &&
      (!status || b.status === status) &&
      (!channel || b.channel === channel) &&
      (!unit || b.units.some((u) => u.id === unit)) &&
      (!start || b.end > start) &&
      (!end || b.start <= end) &&
      (!payment ||
        payment ===
          (BigInt(b.paid) >= BigInt(b.total) ? "paid" : BigInt(b.paid) ? "partial" : "none")),
  )
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {Object.keys(tabs).map((k) => (
          <button
            key={k}
            className="control"
            aria-pressed={tab === k}
            onClick={() => choose(k)}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="sheet grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="sm:col-span-2">
          Buscar
          <input
            placeholder="Nombre o código"
            data-guide="reservas"
            type="search"
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <label>
          Desde
          <input type="date" onChange={(e) => from(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" min={start} onChange={(e) => to(e.target.value)} />
        </label>
        <label>
          Estado
          <select onChange={(e) => state(e.target.value)}>
            <option value="">Todos</option>
            {Object.entries(states).map(([key, title]) => (
              <option key={key} value={key}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Canal
          <select onChange={(e) => source(e.target.value)}>
            <option value="">Todos</option>
            {Array.from(
              new Set([...Object.keys(channels), ...report.rows.map((b) => b.channel)]),
            ).map((k) => (
              <option key={k} value={k}>
                {channels[k] ?? k}
              </option>
            ))}
          </select>
        </label>
        <UnitPicker units={units} set={set} />
        <WithHelp topic="report.payment">
          <label>
            Pago
            <select onChange={(e) => pay(e.target.value)}>
              <option value="">Todos</option>
              <option value="paid">Completo</option>
              <option value="partial">Parcial</option>
              <option value="none">Sin pago</option>
            </select>
          </label>
        </WithHelp>
      </div>
      <div className="flex items-center justify-between text-sm">
        <p>
          {rows.length} {rows.length === 1 ? "reserva" : "reservas"}
        </p>
        <button
          className="control"
          onClick={() =>
            download("reservas", [
              [
                "Código",
                "Nombre",
                "Ingreso",
                "Salida",
                "Unidades",
                "Canal",
                "Estado",
                "Total ARS",
                "Cobrado ARS",
              ],
              ...rows.map((b) => [
                b.code,
                b.name,
                b.start,
                b.end,
                unitNames(b, units),
                channels[b.channel] ?? b.channel,
                states[b.status],
                money(b.total),
                money(b.paid),
              ]),
            ])
          }
        >
          <Download size={16} />
          Exportar CSV
        </button>
      </div>
      <List {...{ rows, units, open }} />
    </div>
  )
}
function Customers({
  report,
  p,
  units,
  open,
  refresh,
}: View & { p: string; refresh: () => void }) {
  const { demo } = useSource()
  const [q, search] = useState(""),
    [selected, choose] = useState(""),
    [message, notify] = useState("")
  const [importing, setImporting] = useState(false)
  const [creating, create] = useState(false)
  function openClient(id: string) {
    refresh()
    create(false)
    choose(id)
    notify("")
  }
  const all = clients(report.rows, report.guests)
  const rows = all.filter(({ contact: b }) => guestMatches(b, q))
  const item = all.find(
    (c) => c.contact.guest === selected || c.bookings.some((b) => b.guest === selected),
  )
  const contact = item?.contact
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1">
          Buscar cliente
          <input
            type="search"
            placeholder="Nombre, correo, teléfono o DNI"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        {!demo && (
          <Button
            variant="outline"
            disabled={!report.guests}
            onClick={() => {
              setImporting(true)
              notify("")
            }}
          >
            Importar clientes
          </Button>
        )}
        {!demo && (
          <Button
            onClick={() => {
              create(true)
              notify("")
            }}
          >
            + Nuevo cliente
          </Button>
        )}
        <button
          className="control"
          onClick={() =>
            download("clientes", [
              [
                "Nombre",
                "Correo",
                "WhatsApp",
                "DNI o pasaporte",
                "Domicilio",
                "Ciudad",
                "Provincia",
                "País",
              ],
              ...rows.map(({ contact: b }) => [
                b.name,
                b.email ?? "",
                b.phone ?? "",
                b.dni ?? b.passport ?? "",
                b.address ?? "",
                b.city ?? "",
                b.province ?? "",
                b.country ?? "",
              ]),
            ])
          }
        >
          Exportar contactos
        </button>
      </div>
      {message && <p role="status">{message}</p>}
      {importing && report.guests && (
        <GuestImport
          p={p}
          guests={report.guests}
          close={() => setImporting(false)}
          refresh={() => {
            search("")
            refresh()
          }}
        />
      )}
      {creating && (
        <Dialog title="Nuevo cliente" close={() => create(false)} error="">
          <div className="p-5">
            <GuestForm
              p={p}
              open={openClient}
              saved={() => {
                create(false)
                search("")
                notify("Cliente creado.")
                refresh()
              }}
            />
          </div>
        </Dialog>
      )}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {!rows.length && (
          <p>Todavía no hay clientes. Se suman solos con cada reserva, o podés importarlos.</p>
        )}
        {rows.map(({ contact: b, stays, spent }) => (
          <button
            className="sheet space-y-2 text-left text-sm"
            key={b.guest}
            onClick={() => {
              choose(b.guest)
              notify("")
            }}
          >
            <strong className="text-base">{b.name}</strong>{" "}
            {stays >= 2 && (
              <span className="rounded-lg bg-secondary p-1 text-xs text-link">Recurrente</span>
            )}
            <p>{b.email ?? b.phone}</p>
            <p>
              {stays} estadías · {pesos(spent)}
            </p>
          </button>
        ))}
      </div>
      {item && contact && (
        <Dialog title={contact.name} wide error="" close={() => choose("")}>
          <div className="space-y-4 p-5 text-sm">
            <p>
              {contact.email} · {contact.phone}
            </p>
            <strong>
              {item.stays} estadías · {pesos(item.spent)}
              {item.bookings.length > 0 &&
                " · " + item.bookings[0].pets + " mascotas en la última reserva"}
            </strong>
            {demo ? (
              <p>
                {contact.notes} {contact.preferences}
              </p>
            ) : (
              <GuestForm
                key={contact.guest}
                contact={contact}
                p={p}
                saved={refresh}
                open={openClient}
              />
            )}
            <h3>Estadías</h3>
            <List
              rows={item.bookings}
              units={units}
              open={(id) => {
                choose("")
                open(id)
              }}
            />
            <h3>Últimas conversaciones</h3>
            {item.bookings
              .flatMap((b) => b.messages)
              .sort((a, b) => b.sent_at.localeCompare(a.sent_at))
              .slice(0, 5)
              .map((m, i) => (
                <p key={i}>
                  {dateLabel(m.sent_at)} · {m.channel} · {m.body}
                </p>
              ))}
            {!item.bookings.some((b) => b.messages.length) && <p>Sin mensajes registrados.</p>}
          </div>
        </Dialog>
      )}
    </div>
  )
}
function Statistics({ report, units, today }: View) {
  const [unit, set] = useState(""),
    [start, from] = useState(today.slice(0, 8) + "01"),
    [end, to] = useState(today)
  const valid = start && end && start <= end
  const compute = (a: string, b: string) => metrics(report, units, a, b, unit)
  const data = valid ? [compute(start, end), compute(previous(start), previous(end))] : []
  const fmt = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 })
  const cards = data.map((m) => ({
    Ocupación: fmt(m.occupancy) + " %",
    "Noches vendidas": m.nights,
    Ingresos: pesos(m.revenue),
    ADR: pesos(m.adr),
    RevPAR: pesos(m.revpar),
    Anticipación: fmt(m.lead) + " días",
    "Estadía promedio": fmt(m.length) + " noches",
    Reservas: m.bookings,
  }))
  return (
    <div className="space-y-5">
      <div className="sheet grid gap-3 sm:grid-cols-3">
        <label>
          Desde
          <input type="date" value={start} onChange={(e) => from(e.target.value)} />
        </label>
        <label>
          Hasta
          <input type="date" value={end} min={start} onChange={(e) => to(e.target.value)} />
        </label>
        <UnitPicker units={units} set={set} />
      </div>
      {valid ? (
        <>
          <p className="text-sm text-muted-foreground">
            Comparación con el período del {previous(start)} al {previous(end)}
          </p>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {Object.entries(cards[0]).map(([key, value]) => (
              <div key={key} className="sheet space-y-2 text-sm">
                <p className="flex items-center justify-between gap-2">
                  <span>{key}</span> <Help topic={"metric." + key} />
                </p>
                <strong className="block text-lg text-link lg:text-2xl">{value}</strong>
                <p className="text-xs text-muted-foreground">
                  Año anterior · {cards[1][key as keyof (typeof cards)[number]]}
                </p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(["channels", "coupons"] as const).map((key) => {
              const keys = Array.from(new Set(data.flatMap((m) => [...m[key].keys()])))
              return (
                <section className="sheet space-y-3" key={key}>
                  <h2>{key === "channels" ? "Reservas por canal" : "Uso de cupones"}</h2>
                  {!keys.length && (
                    <p>Sin movimientos en este período. Probá con otras fechas.</p>
                  )}
                  {keys.map((k) => (
                    <div key={k} className="text-sm">
                      <p className="flex justify-between gap-3">
                        <strong>{key === "channels" ? (channels[k] ?? k) : k}</strong>
                        {data[0][key].get(k) ?? 0} · Anterior {data[1][key].get(k) ?? 0}
                      </p>
                      {data.map((m, i) => (
                        <div
                          key={i}
                          className={"my-1 h-2 rounded " + (i ? "bg-chart-alt" : "bg-chart")}
                          style={{
                            width:
                              (100 * (m[key].get(k) ?? 0)) /
                                Math.max(1, ...data.map((v) => v.bookings)) +
                              "%",
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </section>
              )
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Se cuentan reservas confirmadas, en casa y finalizadas. Los ingresos incluyen
            adicionales. ADR y RevPAR usan alojamiento neto por noche vendida y disponible,
            respectivamente. Se descuentan los bloqueos.
          </p>
        </>
      ) : (
        <p>Elegí un período válido.</p>
      )}
    </div>
  )
}
function Home({
  report,
  units,
  today,
  open,
  clean,
  visitKey,
}: View & { clean: () => void; visitKey: string }) {
  const [last] = useState(() => localStorage.getItem(visitKey))
  useEffect(() => {
    localStorage.setItem(visitKey, new Date().toISOString())
  }, [visitKey])
  const rows = report.rows.filter(active)
  const arrivals = rows.filter((b) => b.start === today)
  const house = rows.filter((b) => b.status === "in_house")
  const verify = rows.filter((b) => b.verify)
  const groups: Record<string, Reservation[]> = {
    Llegadas: arrivals,
    Salidas: report.rows.filter(
      (b) => b.end === today && (active(b) || b.status === "completed"),
    ),
    "En casa": house,
    "Señas por verificar": verify,
    "Reservas nuevas": report.rows.filter(
      (b) => last && Date.parse(b.created) > Date.parse(last),
    ),
    "Check-in incompleto": rows.filter(
      (b) =>
        !b.checkin &&
        b.start >= today &&
        b.start <= shift(today, 7) &&
        b.status === "confirmed",
    ),
  }
  const [selected, show] = useState("Llegadas")
  return (
    <div className="space-y-5">
      <h2>Hoy · {dateLabel(today)}</h2>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-5">
        {Object.entries(groups)
          .slice(0, 4)
          .map(([label, bookings]) => (
            <button
              key={label}
              className="sheet text-left text-sm"
              aria-pressed={selected === label}
              onClick={() => show(label)}
            >
              {label}
              <strong className="block text-2xl text-link">
                {label === "En casa"
                  ? house.reduce((n, b) => n + b.people, 0)
                  : bookings.length}
              </strong>
            </button>
          ))}
        <button className="sheet text-left text-sm" onClick={clean}>
          Por limpiar
          <strong className="block text-2xl text-link">
            {units.filter((u) => u.cleaning === "dirty").length}
          </strong>
        </button>
      </div>
      <div className="grid gap-4 xl:grid-cols-[3fr_2fr]">
        <section className="sheet space-y-4">
          <h2>Próximos 7 días</h2>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: 7 }, (_, i) => {
              const day = shift(today, i + 1)
              const blocked = report.blocks.filter((b) => b.start <= day && b.end > day).length
              const count = rows
                .filter((b) => b.start <= day && b.end > day)
                .reduce((n, b) => n + b.units.length, 0)
              const pct = Math.round((count * 100) / Math.max(1, units.length - blocked))
              return (
                <div key={day}>
                  <strong>{pct}%</strong>
                  <div className="mx-auto my-2 flex h-20 w-5 items-end overflow-hidden rounded bg-secondary">
                    <div className="w-full bg-chart" style={{ height: pct + "%" }} />
                  </div>
                  {dateLabel(day, { weekday: "short", day: "numeric" })}
                </div>
              )
            })}
          </div>
          <button className="control" onClick={() => show("Reservas nuevas")}>
            Reservas nuevas desde tu visita · {groups["Reservas nuevas"].length}
          </button>
        </section>
        <section className="sheet grid content-start gap-3 text-sm">
          <h2 className="flex items-center gap-2">
            Alertas <Help topic="report.alerts" />
          </h2>
          <p>{report.holds} bloqueos de pago vencen en 5 minutos</p>
          <button
            className="text-left text-link underline"
            onClick={() => show("Señas por verificar")}
          >
            {verify.length} transferencias por verificar
          </button>
          <button
            className="text-left text-link underline"
            onClick={() => show("Check-in incompleto")}
          >
            {groups["Check-in incompleto"].length} check-ins incompletos
          </button>
          {report.holidays.map((h) => (
            <p key={h}>Revisá la tarifa del fin de semana largo · {h}</p>
          ))}
        </section>
      </div>
      <h2>{selected}</h2>
      <List rows={groups[selected]} open={open} units={units} />
    </div>
  )
}

export function Reports(props: {
  p: string
  page: string
  today: string
  units: Unit[]
  open: (id: string) => void
  epoch: number
  refresh: () => void
  clean: () => void
  email: string
}) {
  const { loadReport } = useSource()
  const [report, set] = useState<Report>()
  const [error, fail] = useState(false)
  const { p, page, epoch } = props
  useEffect(() => {
    let current = true
    loadReport(p, page === "Clientes")
      .then((v) => {
        if (current) {
          set(v)
          fail(false)
        }
      })
      .catch(() => {
        if (current) fail(true)
      })
    return () => {
      current = false
    }
  }, [p, page, epoch, loadReport])
  if (error)
    return (
      <button className="control" onClick={props.refresh}>
        Falló la consulta. Reintentar
      </button>
    )
  if (!report) return <p>Cargando…</p>
  const view = { ...props, report }
  switch (page) {
    case "Inicio":
      return <Home {...view} visitKey={"visit-" + p + props.email} />
    case "Clientes":
      return <Customers {...view} />
    case "Métricas":
      return <Statistics {...view} />
    default:
      return <Reservations {...view} />
  }
}
