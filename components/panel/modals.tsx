import { Help, WithHelp } from "./help"
import { IcalDetails } from "./ical-detail"
import { ManualQuote, type ManualStay } from "./manual-quote"
import { phoneKey } from "@/lib/guests"
import { arrivalSheet, printSheet } from "@/lib/arrival-sheet"
import { GuestData } from "./guest-data"
import { loadGuests } from "@/app/(panel)/panel/actions"
import type { Guest } from "@/lib/reports"
import { guestMatches } from "@/lib/guests"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { X, Printer, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  active,
  channels,
  dateLabel,
  decimal,
  money,
  offset,
  shift,
  states,
  values,
  type CalendarData,
  type Block,
  type Detail,
  type Rate,
  type Save,
} from "@/lib/panel"

export type Editor =
  | { kind: "new"; unit: string; date: string }
  | { kind: "price"; type: string; date: string; rate: Rate }
  | { kind: "block"; block: Block }

export function Dialog({
  title,
  children,
  close,
  wide = false,
  error,
}: {
  title: string
  children: ReactNode
  close: () => void
  wide?: boolean
  error: string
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
      onCancel={close}
      className={
        "m-auto max-h-[92dvh] rounded-lg bg-white text-foreground shadow-xl backdrop:bg-black/40 " +
        (wide ? "w-[min(94vw,980px)]" : "w-[min(94vw,520px)]")
      }
    >
      <div className="sticky top-0 z-10 border-b bg-white">
        <div className="flex items-center justify-between px-5 py-3">
          <h2 className="text-lg">{title}</h2>
          <button className="control" aria-label="Cerrar" onClick={close}>
            <X size={16} />
          </button>
        </div>
        {error && (
          <p role="alert" className="bg-red-50 px-5 py-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
      {children}
    </dialog>
  )
}

type Common = {
  data: CalendarData
  save: Save
  close: () => void
  busy: boolean
  error: string
}
export function EditorModal({
  data,
  save,
  close,
  busy,
  error,
  editor: e,
  propertyId,
}: Common & { editor: Editor; propertyId?: string }) {
  const [query, search] = useState(""),
    [chosen, choose] = useState<Guest>(),
    [guests, setGuests] = useState<Guest[]>(),
    [failed, fail] = useState(false)
  const found = guests?.filter((g) => guestMatches(g, query)).slice(0, 8)
  const [blocking, toggle] = useState(false)
  const [stay, setStay] = useState<ManualStay | null>(() =>
    e.kind === "new"
      ? {
          type: data.units.find((u) => u.id === e.unit)?.type ?? "",
          start: e.date,
          end: shift(e.date, 1),
          adults: 2,
          children: 0,
          babies: 0,
          pets: 0,
        }
      : null,
  )
  if (e.kind === "block") {
    const { block } = e
    if (block.ical)
      return (
        <Dialog title="Detalle de iCal" close={close} error="">
          <IcalDetails
            detail={block.ical}
            end={block.end}
            unit={data.units.find((u) => u.id === block.unit)?.name ?? "—"}
          />
        </Dialog>
      )
    return (
      <Dialog error={error} title="Bloqueo" close={close}>
        <div className="space-y-4 p-5">
          <p>
            {block.reason} · {block.start} — {block.end}
          </p>
          <Button disabled={busy} onClick={() => save({ action: "unblock", id: block.id })}>
            Quitar bloqueo
          </Button>
        </div>
      </Dialog>
    )
  }
  const rate = e.kind === "price"
  return (
    <Dialog
      title={rate ? "Editar tarifa" : blocking ? "Nuevo bloqueo" : "Nueva reserva"}
      close={close}
      error={error}
    >
      <form
        onChange={(ev) => {
          if (rate) return
          const f = values(ev.currentTarget) as Record<string, string>
          const type = data.units.find((u) => u.id === f.unit)?.type
          setStay(
            type && f.start && f.end > f.start && f.adults !== undefined
              ? {
                  type,
                  start: f.start,
                  end: f.end,
                  adults: Number(f.adults),
                  children: Number(f.children),
                  babies: Number(f.babies),
                  pets: Number(f.pets),
                }
              : null,
          )
        }}
        onSubmit={(ev) => {
          ev.preventDefault()
          const fields = values(ev.currentTarget)
          void save(
            rate
              ? { action: "rate", type: e.type, ...fields }
              : { action: blocking ? "block" : "create", ...fields },
          )
        }}
      >
        <fieldset disabled={busy} className="grid gap-4 p-5">
          {!rate && (
            <>
              <div className="flex items-center gap-2">
                <span className="order-last">
                  <Help topic="booking.type" />
                </span>
                {["Reserva", "Bloqueo"].map((text, i) => (
                  <Button
                    key={text}
                    type="button"
                    variant={blocking === !!i ? "default" : "outline"}
                    onClick={() => toggle(!!i)}
                  >
                    {text}
                  </Button>
                ))}
              </div>
              <WithHelp topic="booking.unit">
                <label>
                  Unidad
                  <select name="unit" defaultValue={e.unit} required>
                    {data.units.map((u) => (
                      <option
                        key={u.id}
                        disabled={u.cleaning === "out_of_service"}
                        value={u.id}
                      >
                        {u.name} · {data.types.find((t) => t.id === u.type)?.name}
                      </option>
                    ))}
                  </select>
                </label>
              </WithHelp>
            </>
          )}
          <div className="pair">
            <label>
              {rate ? "Desde" : "Ingreso"}
              <input name="start" type="date" defaultValue={e.date} required />
            </label>
            <label>
              {rate ? "Hasta inclusive" : "Salida"}
              <input
                name="end"
                type="date"
                defaultValue={rate ? e.date : shift(e.date, 1)}
                required
              />
            </label>
          </div>
          {rate ? (
            <div className="pair">
              <WithHelp topic="booking.price">
                <label>
                  Precio por noche ($)
                  <input
                    name="price"
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    defaultValue={e.rate.price ? decimal(e.rate.price) : ""}
                  />
                </label>
              </WithHelp>
              <WithHelp topic="booking.min">
                <label>
                  Estadía mínima
                  <input name="min" type="number" min="1" required defaultValue={e.rate.min} />
                </label>
              </WithHelp>
            </div>
          ) : blocking ? (
            <label>
              Motivo
              <input name="reason" placeholder="Mantenimiento" />
            </label>
          ) : (
            <>
              {propertyId &&
                (chosen ? (
                  <div className="flex items-center justify-between rounded-xl bg-secondary p-3 text-sm">
                    <input type="hidden" name="guest_id" value={chosen.guest} />
                    <span>Cliente seleccionado {chosen.dni && " · DNI " + chosen.dni}</span>
                    <button
                      className="underline"
                      type="button"
                      onClick={() => {
                        choose(undefined)
                        search("")
                      }}
                    >
                      Cambiar
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <WithHelp topic="booking.client">
                      <label>
                        Buscar cliente existente
                        <input
                          type="search"
                          autoComplete="off"
                          value={query}
                          placeholder="Nombre, WhatsApp, email o DNI"
                          onFocus={() => {
                            if (!guests) {
                              fail(false)
                              void loadGuests(propertyId)
                                .then(setGuests)
                                .catch(() => fail(true))
                            }
                          }}
                          onChange={(e) => search(e.target.value)}
                        />
                      </label>
                    </WithHelp>
                    {query.trim() && (
                      <div className="max-h-44 overflow-auto text-sm">
                        {failed
                          ? "No pudimos buscar. Volvé a enfocar el buscador."
                          : !found
                            ? "Buscando…"
                            : !found.length
                              ? "Sin coincidencias. Completá los datos abajo."
                              : found.map((g) => (
                                  <button
                                    key={g.guest}
                                    type="button"
                                    className="block w-full break-words rounded-lg border-b p-2 text-left hover:bg-secondary"
                                    onClick={() => choose(g)}
                                  >
                                    <strong>{g.name}</strong>
                                    <br />
                                    {[g.phone, g.email, g.dni].filter(Boolean).join(" · ")}
                                  </button>
                                ))}
                      </div>
                    )}
                  </div>
                ))}
              <label>
                Nombre y apellido
                <input
                  key={chosen?.guest ?? "nuevo"}
                  readOnly={!!chosen}
                  defaultValue={chosen?.name ?? ""}
                  name="name"
                  required
                  maxLength={100}
                />
              </label>
              <div className="pair">
                <label>
                  Adultos
                  <input type="number" name="adults" min={1} defaultValue={2} required />
                </label>
                <label>
                  Niños
                  <input type="number" name="children" min={0} defaultValue={0} required />
                </label>
              </div>
              <div className="pair">
                <label>
                  Bebés
                  <input type="number" name="babies" min={0} defaultValue={0} required />
                </label>
                <label>
                  Mascotas
                  <input type="number" name="pets" min={0} defaultValue={0} required />
                </label>
              </div>
              <div className="pair">
                <label>
                  Email
                  <input
                    key={chosen?.guest ?? "nuevo"}
                    readOnly={!!chosen}
                    defaultValue={chosen?.email ?? ""}
                    name="email"
                    type="email"
                  />
                </label>
                <label>
                  WhatsApp
                  <input
                    key={chosen?.guest ?? "nuevo"}
                    readOnly={!!chosen}
                    defaultValue={chosen?.phone ?? ""}
                    name="phone"
                    type="tel"
                    placeholder="+54…"
                  />
                </label>
              </div>
              <WithHelp topic="booking.channel">
                <label>
                  Canal
                  <select name="channel">
                    {Object.entries(channels).map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              </WithHelp>
              <WithHelp topic="booking.notes">
                <label>
                  Notas internas
                  <textarea name="notes" />
                </label>
              </WithHelp>
            </>
          )}
          {!rate && !blocking && propertyId && stay && (
            <ManualQuote property={propertyId} stay={stay} />
          )}
          <Button>
            {rate ? "Guardar tarifa" : blocking ? "Crear bloqueo" : "Crear reserva"}
          </Button>
        </fieldset>
      </form>
    </Dialog>
  )
}

const when = (date: string) =>
  dateLabel(date, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
const paymentMethods: Record<string, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
}
const origins: Record<string, string> = {
  manual: "Manual",
  mercadopago: "Web · Mercado Pago",
  transfer: "Web · Transferencia",
  whatsapp: "Web · WhatsApp",
}
const entities: Record<string, string> = {
  bookings: "Reserva",
  booking_units: "Unidad",
  booking_extras: "Adicional",
  payments: "Pago",
  holds: "Bloqueo temporal",
  checkins: "Check-in",
}
const operations: Record<string, string> = { INSERT: "Alta", UPDATE: "Cambio", DELETE: "Baja" }
function historyLabel(h: Detail["history"][number]) {
  if (h.description) return h.description
  const change = [h.before, h.after]
    .filter((value): value is string => Boolean(value))
    .map(
      (value) =>
        states[value] ??
        (
          { paid: "Pagado", in_payment: "En pago", expired: "Vencida" } as Record<
            string,
            string
          >
        )[value] ??
        value,
    )
  return [
    entities[h.entity] ?? h.entity,
    operations[h.action] ?? h.action,
    [...new Set(change)].join(" → "),
  ]
    .filter(Boolean)
    .join(" · ")
}

export function BookingModal({
  data,
  save,
  close,
  busy,
  error,
  booking: b,
  owner,
  property,
  propertyId,
}: Common & { booking: Detail; owner: boolean; property: string; propertyId: string }) {
  const [cancel, setCancel] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [template, setTemplate] = useState(0)
  const templates = b.templates.length
    ? b.templates
    : [
        {
          event: "Estadía",
          body: "Hola {nombre}, te escribimos desde {alojamiento} por tu reserva {codigo}, del {fecha_ingreso} al {fecha_salida}. El saldo es de {saldo}.",
        },
      ]
  const vars: Record<string, string> = {
    nombre: b.name,
    alojamiento: property,
    codigo: b.code,
    fecha_ingreso: b.start,
    fecha_salida: b.end,
    saldo: money(b.balance),
    total: money(b.total),
    sena: money(b.deposit),
  }
  const body = (templates[template] ?? templates[0]).body.replace(
    /\{(\w+)\}/g,
    (whole, key) =>
      Object.hasOwn(b.variables, key)
        ? (b.variables[key] ?? "")
        : Object.hasOwn(vars, key)
          ? vars[key]
          : whole,
  )
  const cmd = (action: string, fields: Record<string, string> = {}, keep = true) =>
    save({ id: b.id, version: b.version, action, ...fields }, keep)
  const editable = active(b)
  return (
    <Dialog title={"Reserva · " + b.code} wide close={close} error={error}>
      <fieldset disabled={busy} className="grid min-w-0 text-sm md:grid-cols-[40%_60%]">
        <div className="min-w-0 space-y-5 bg-background p-5 sm:p-7">
          <details>
            <summary className="cursor-pointer text-2xl font-semibold text-link">
              {b.name}
            </summary>
            <div className="mt-3 space-y-1 break-words">
              <p>{b.email}</p>
              <p>{b.whatsapp}</p>
              <p>DNI · {b.dni ?? b.passport ?? "Sin cargar"}</p>
              <p>{b.stays} estadías</p>
              <p>{b.guestNotes}</p>
            </div>
          </details>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={
                "rounded-full px-3 py-1 font-medium " +
                (b.status === "cancelled"
                  ? "bg-error-bg text-error-ink"
                  : b.status === "pending"
                    ? "bg-warning-bg text-warning-ink"
                    : "bg-secondary text-link")
              }
            >
              {states[b.status] ?? b.status}
            </span>
            <span>
              {channels[b.channel] ?? b.channel} · {origins[b.origin] ?? b.origin}
            </span>
          </div>
          <p>
            {BigInt(b.paid) >= BigInt(b.deposit) ? "Seña pagada" : "Seña pendiente"} ·{" "}
            {money(b.deposit)}
          </p>
          <div className="rounded-lg border bg-white p-4">
            <div className="flex justify-between">
              <div>
                Ingreso<strong className="block">{dateLabel(b.start)}</strong>
                {b.arrival?.slice(0, 5)}
              </div>
              <div>
                Salida<strong className="block">{dateLabel(b.end)}</strong>
                {b.departure?.slice(0, 5)}
              </div>
            </div>
            <p className="mt-3 border-t pt-3">
              {offset(b.start, b.end)} noche(s) · {b.units.map((u) => u.name).join(", ")}
            </p>
          </div>
          {editable && (
            <details>
              <summary>Editar unidades y fechas</summary>
              {b.units.map((unit) => (
                <form
                  key={unit.id + b.version}
                  className="mt-3 grid gap-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void cmd("move", { fromUnit: unit.id, ...values(e.currentTarget) })
                  }}
                >
                  <label>
                    Unidad {unit.name}
                    <select name="unit" defaultValue={unit.id}>
                      {data.units.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Ingreso
                    <input type="date" name="start" required defaultValue={b.start} />
                  </label>
                  <label>
                    Salida
                    <input type="date" name="end" required defaultValue={b.end} />
                  </label>
                  <p>Las fechas se aplican a toda la reserva.</p>
                  <Button>Guardar estadía</Button>
                </form>
              ))}
            </details>
          )}
          <p className="text-muted-foreground">Creada el {when(b.created)}</p>
          {b.whatsapp && (
            <div className="grid gap-2">
              <WithHelp topic="booking.template">
                <label>
                  Plantilla de WhatsApp
                  <select
                    value={template}
                    onChange={(e) => setTemplate(Number(e.target.value))}
                  >
                    {templates.map((t, i) => (
                      <option value={i} key={t.event}>
                        {t.event}
                      </option>
                    ))}
                  </select>
                </label>
              </WithHelp>
              <p className="whitespace-pre-line break-words">{body}</p>
              <Button asChild>
                <a
                  target="_blank"
                  rel="noopener noreferrer"
                  href={
                    "https://wa.me/" +
                    phoneKey(b.whatsapp) +
                    "?text=" +
                    encodeURIComponent(body)
                  }
                  onClick={() => void cmd("whatsapp", { body })}
                >
                  <MessageCircle />
                  Abrir WhatsApp
                </a>
              </Button>
            </div>
          )}
          <div className="grid gap-2 print:hidden">
            {b.status === "confirmed" && (
              <Button onClick={() => cmd("checkin")}>Marcar check-in</Button>
            )}
            {b.status === "in_house" && (
              <Button onClick={() => cmd("checkout")}>Marcar check-out</Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                if (!printSheet(arrivalSheet(b, property))) setBlocked(true)
              }}
            >
              <Printer />
              Imprimir ficha
            </Button>
            {blocked && (
              <p role="alert">Permití las ventanas emergentes para imprimir la ficha.</p>
            )}
            {editable &&
              (cancel ? (
                <div className="space-y-2">
                  <p>¿Querés cancelar la reserva y liberar las unidades?</p>
                  <Button className="bg-destructive" onClick={() => cmd("cancel", {}, false)}>
                    Confirmar cancelación
                  </Button>{" "}
                  <button onClick={() => setCancel(false)}>Volver</button>
                </div>
              ) : (
                <button className="py-2 text-destructive" onClick={() => setCancel(true)}>
                  Cancelar reserva
                </button>
              ))}
          </div>
        </div>
        <div className="min-w-0 space-y-5 p-5 sm:p-7">
          <h3 className="flex items-center gap-2">
            Huéspedes <Help topic="booking.guests" />
          </h3>
          <p>
            {b.adults} adultos · {b.children} niños · {b.babies} bebés · {b.pets} mascotas
          </p>
          <GuestData key={b.id} p={propertyId} booking={b} readOnly={!propertyId} />
          <h3>Extras</h3>
          {!b.extras.length && <p>Sin adicionales</p>}
          {b.extras.map((e, i) => (
            <p key={i}>
              {e.quantity} × {e.name} · {money(e.price)} {e.at && when(e.at)}
            </p>
          ))}
          <details className="border-y py-4">
            <summary>Total de la estadía · {money(b.total)}</summary>
            {b.units.map((u) => (
              <div className="mt-3" key={u.id}>
                <strong>{u.name}</strong>
                {u.prices.map((v, i) => (
                  <p key={i}>
                    {dateLabel(shift(b.start, i))} · {money(v)}
                  </p>
                ))}
              </div>
            ))}
            <p>Descuentos · {money(b.discount)}</p>
          </details>
          <p>Pagos acreditados · {money(b.paid)}</p>
          <p className="text-lg font-semibold text-link">
            A pagar en el alojamiento · {money(b.balance)}
          </p>
          {owner && editable && (
            <WithHelp topic="booking.balance">
              <details>
                <summary>Editar saldo</summary>
                <form
                  key={b.version}
                  className="mt-2 flex flex-wrap items-end gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void cmd("balance", values(e.currentTarget))
                  }}
                >
                  <label>
                    Saldo ($)
                    <input
                      required
                      type="number"
                      name="amount"
                      defaultValue={decimal(b.balance)}
                      min="0"
                      max={decimal(b.total)}
                      step="0.01"
                    />
                  </label>
                  <Button>Guardar saldo</Button>
                </form>
              </details>
            </WithHelp>
          )}
          <h3>Pagos registrados</h3>
          {!b.payments.length && <p>Sin pagos registrados</p>}
          {b.payments.map((pay) => (
            <p key={pay.id}>
              {when(pay.date)} ·{" "}
              {pay.method === "mercadopago"
                ? "Mercado Pago"
                : (paymentMethods[pay.method] ?? pay.method)}{" "}
              · {money(pay.amount)} ·{" "}
              {pay.status === "refund_pending"
                ? "Devolución pendiente"
                : pay.status === "pending"
                  ? "Pendiente"
                  : "Acreditado"}{" "}
              {owner && editable && pay.status === "pending" && (
                <Button onClick={() => cmd("payment", { payment: pay.id })}>
                  Verificar seña
                </Button>
              )}
            </p>
          ))}
          {owner && editable && (
            <WithHelp topic="booking.payment">
              <details>
                <summary>Registrar pago</summary>
                <form
                  className="mt-2 grid gap-3"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const form = e.currentTarget
                    void cmd("payment", values(form)).then((ok) => {
                      if (ok) form.reset()
                    })
                  }}
                >
                  <div className="pair">
                    <label>
                      Importe ($)
                      <input required name="amount" type="number" min="0.01" step="0.01" />
                    </label>
                    <label>
                      Medio
                      <select name="method">
                        {Object.entries(paymentMethods).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <Button>Guardar pago</Button>
                </form>
              </details>
            </WithHelp>
          )}
          <h3 className="flex items-center gap-2">
            Check-in online <Help topic="booking.checkin" />
          </h3>
          <p>
            {b.checkin
              ? [
                  b.checkin.accepted ? "Normas aceptadas" : "Sin aceptar normas",
                  b.checkin.arrival && when(b.checkin.arrival),
                  b.checkin.plate,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "Sin completar"}
          </p>
          <details>
            <summary>Mensajes y correos ({b.messages.length})</summary>
            {b.messages.map((m, i) => (
              <p key={i} className="mt-2">
                {when(m.at)} · {m.event} ·{" "}
                {{
                  sent: "Enviado",
                  queued: "En cola",
                  sending: "Enviando",
                  failed: "Falló el envío",
                  opened: "Chat abierto",
                }[m.status] ?? m.status}{" "}
                {m.channel === "email" &&
                  !["Devolución pendiente", "Transferencia declarada"].includes(m.event) &&
                  b.email && (
                    <a
                      className="underline"
                      href={
                        "mailto:" +
                        encodeURIComponent(b.email) +
                        "?subject=" +
                        encodeURIComponent(m.event) +
                        "&body=" +
                        encodeURIComponent(m.body)
                      }
                    >
                      Reenviar por correo
                    </a>
                  )}
              </p>
            ))}
          </details>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault()
              void cmd("notes", values(e.currentTarget))
            }}
          >
            <label>
              Notas internas
              <textarea key={b.notes} name="notes" rows={3} defaultValue={b.notes ?? ""} />
            </label>
            <Button variant="outline">Guardar notas</Button>
          </form>
          <details open>
            <summary>Historial de cambios</summary>
            {b.history.map((h, i) => (
              <p key={i} className="border-b py-2 text-xs">
                {when(h.at)} · {historyLabel(h)} · {h.actor?.slice(0, 8) ?? "Sistema"}
              </p>
            ))}
          </details>
        </div>
      </fieldset>
    </Dialog>
  )
}
