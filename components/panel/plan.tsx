"use client"
import { useEffect, useState } from "react"
import {
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Lock,
  RefreshCw,
  Sparkles,
  Trash2,
  CalendarSync,
  Palette,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { templates, type Template } from "@/lib/booking"
import { prices, sources, type PlanData } from "@/lib/plan"
import { pesos } from "@/lib/money"
import { Design } from "./design"
import { useSource } from "./source"

const day = (v: string | null) =>
  v
    ? new Date(v).toLocaleDateString("es-AR", {
        day: "numeric",
        month: "long",
        timeZone: "America/Argentina/Cordoba",
      })
    : ""
const ago = (v: string | null) => {
  if (!v) return "Todavía no se sincronizó"
  const min = Math.round((Date.now() - Date.parse(v)) / 60000)
  return "Sincronizado hace " + (min < 60 ? min + " min" : Math.round(min / 60) + " h")
}

// Miniaturas esquemáticas de cada plantilla para elegir sin salir del panel.
function Thumb({ k }: { k: Template }) {
  const box = "rounded-[3px] bg-primary/25"
  const line = "h-1 rounded bg-foreground/20"
  return (
    <div className="aspect-[4/3] overflow-hidden rounded-lg border bg-white p-2">
      {k === "clasica" && (
        <div className="grid h-full grid-cols-[2fr_3fr] gap-1.5">
          <div className="space-y-1 rounded-[3px] border p-1">
            <div className={line + " w-3/4"} />
            <div className="h-2 rounded border" />
            <div className="h-2 rounded border" />
            <div className="h-2 rounded bg-primary" />
          </div>
          <div className={box} />
        </div>
      )}
      {k === "galeria" && (
        <div className="flex h-full flex-col gap-1">
          <div className="grid h-1/2 grid-cols-4 grid-rows-2 gap-0.5">
            <div className={box + " col-span-2 row-span-2"} />
            <div className={box} />
            <div className={box} />
            <div className={box} />
            <div className={box} />
          </div>
          <div className="grid flex-1 grid-cols-[3fr_2fr] gap-1.5">
            <div className="grid grid-cols-3 gap-1">
              <div className={box} />
              <div className={box} />
              <div className={box} />
            </div>
            <div className="rounded-[3px] border p-1">
              <div className="mt-auto h-2 rounded bg-primary" />
            </div>
          </div>
        </div>
      )}
      {k === "explorar" && (
        <div className="flex h-full flex-col gap-1">
          <div className="relative h-1/2 rounded-[3px] bg-primary/40">
            <div className="absolute inset-x-3 -bottom-1.5 h-3 rounded-full border bg-white" />
          </div>
          <div className="mt-2 grid flex-1 grid-cols-3 gap-1">
            <div className={box} />
            <div className={box} />
            <div className={box} />
          </div>
        </div>
      )}
      {k === "compacta" && (
        <div className="mx-auto flex h-full w-1/2 flex-col gap-1 border-x px-1">
          <div className={box + " h-2/5"} />
          <div className={line + " w-3/4"} />
          <div className="flex gap-1">
            <div className={box + " h-5 flex-1"} />
            <div className={box + " h-5 flex-1"} />
          </div>
          <div className="mt-auto h-2 rounded bg-primary" />
        </div>
      )}
    </div>
  )
}

function Locked({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-secondary/70 p-4 text-sm">
      <Lock size={18} className="mt-0.5 shrink-0 text-link" />
      <div>{children}</div>
    </div>
  )
}

export function Plan({ p, design = false }: { p: string; design?: boolean }) {
  const { loadPlan, updatePlan, syncNow } = useSource()
  const [plan, set] = useState<PlanData>()
  const [message, notify] = useState("")
  const [busy, lock] = useState(false)
  const [copied, copy] = useState("")
  useEffect(() => {
    let ok = true
    loadPlan(p)
      .then((v) => ok && set(v))
      .catch(() => notify("No pudimos leer tu plan."))
    return () => {
      ok = false
    }
  }, [p, loadPlan])
  if (!plan) return <p>{message || "Cargando tu plan…"}</p>
  const founder = Boolean(plan.founder)
  const base = founder ? prices.founderBase : prices.base
  const pro = founder ? prices.founderPro : prices.pro
  const origin = typeof location === "undefined" ? "" : location.origin
  async function run(action: () => Promise<PlanData | string>, ok: string) {
    lock(true)
    notify("")
    try {
      const result = await action()
      if (typeof result === "string") notify(result)
      else {
        set(result)
        notify(ok)
      }
    } catch {
      notify("No se pudo completar. Revisá la conexión.")
    } finally {
      lock(false)
    }
  }
  function share(text: string) {
    void navigator.clipboard?.writeText(text)
    copy(text)
  }
  if (design)
    return (
      <div className="space-y-5">
        <Design p={p} />
        {message && (
          <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
            {message}
          </p>
        )}
        <section className="sheet space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2">
              <Palette size={20} /> Plantilla de tu página
            </h2>
            <a
              className="flex items-center gap-1 text-sm text-link"
              href={origin + "/" + plan.slug}
              target="_blank"
              rel="noreferrer"
            >
              Ver página pública <ExternalLink size={16} />
            </a>
          </div>
          <p className="text-sm text-muted-foreground">
            Cambia solo la portada. La búsqueda por fechas y los pasos de reserva son los
            mismos.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(Object.keys(templates) as Template[]).map((k) => {
              const blocked = k !== "clasica" && !plan.pro
              const active = plan.template === k
              return (
                <button
                  key={k}
                  disabled={busy || blocked}
                  onClick={() =>
                    !active &&
                    run(
                      () => updatePlan(p, "template", { template: k }),
                      "Listo: tu página ya usa el diseño " + templates[k][0] + ".",
                    )
                  }
                  className={
                    "rounded-xl border p-3 text-left text-sm transition " +
                    (active ? "ring-2 ring-primary" : "hover:border-primary") +
                    (blocked ? " opacity-60" : "")
                  }
                >
                  <Thumb k={k} />
                  <strong className="mt-2 flex items-center gap-1">
                    {templates[k][0]}
                    {k !== "clasica" && (
                      <span className="ml-auto flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-link">
                        {blocked && <Lock size={11} />} Pro
                      </span>
                    )}
                  </strong>
                  <span className="text-muted-foreground">{templates[k][1]}</span>
                  {active && (
                    <span className="mt-1 block font-semibold text-link">En uso</span>
                  )}
                </button>
              )
            })}
          </div>
        </section>
      </div>
    )
  return (
    <div className="space-y-5">
      {message && (
        <p role="status" className="rounded-lg bg-secondary p-3 text-sm">
          {message}
        </p>
      )}
      <section className="sheet space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2>Tu plan</h2>
          <span
            className={
              "rounded-full px-3 py-1 text-xs font-bold " +
              (plan.contracted
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-link")
            }
          >
            {plan.contracted ? "Pro" : plan.trial ? "Prueba con todo Pro" : "Base"}
          </span>
          {founder && (
            <span className="rounded-full bg-notice px-3 py-1 text-xs font-bold text-notice-ink">
              Fundador #{plan.founder}
            </span>
          )}
        </div>
        {plan.trial && plan.until && (
          <p className="text-sm">
            Hasta el {day(plan.until)} probás todas las funciones Pro. Después elegís con qué
            plan seguir.
          </p>
        )}
        {founder && (
          <p className="text-sm text-muted-foreground">
            Sos uno de los 10 fundadores: tu precio queda congelado hasta el{" "}
            {day(plan.founderUntil)}.
          </p>
        )}
        {!plan.contracted && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border p-4">
              <strong>Base</strong>
              <p className="my-1 text-2xl font-semibold">
                {pesos(BigInt(base))} <span className="text-sm font-normal">por mes</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Página de reservas, calendario, señas por transferencia, avisos por mail a
                huéspedes y a vos, equipo e informes.
              </p>
            </div>
            <div className="rounded-xl border-2 border-primary p-4">
              <strong className="flex items-center gap-1">
                <Sparkles size={16} /> Pro
              </strong>
              <p className="my-1 text-2xl font-semibold">
                {pesos(BigInt(pro))} <span className="text-sm font-normal">por mes</span>
              </p>
              <p className="text-sm text-muted-foreground">
                Todo lo de Base + 4 diseños de página, sincronización con Airbnb y Booking,
                cobro con tarjeta por Mercado Pago, reseñas en tu página, tu dominio .com.ar
                incluido y mensajes por WhatsApp (en desarrollo, listos el 23/12).
              </p>
              {plan.upgrade ? (
                <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-link">
                  <Check size={16} /> Pedido recibido. Te escribimos para activarlo.
                </p>
              ) : (
                <Button
                  className="mt-3"
                  disabled={busy}
                  onClick={() =>
                    run(
                      () => updatePlan(p, "upgrade", {}),
                      "Listo. Te escribimos para activar el plan Pro.",
                    )
                  }
                >
                  Quiero el plan Pro
                </Button>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="sheet space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2">
            <CalendarSync size={20} /> Airbnb y Booking
          </h2>
          {plan.pro && plan.feeds.length > 0 && (
            <button
              className="control"
              disabled={busy}
              onClick={() => run(() => syncNow(p), "Calendarios actualizados.")}
            >
              <RefreshCw size={15} /> Sincronizar ahora
            </button>
          )}
        </div>
        {!plan.pro ? (
          <Locked>
            <strong>Incluido en Pro.</strong> Conectá el calendario de cada unidad con Airbnb y
            Booking para que una reserva en cualquier lado bloquee las fechas en todos y no
            tengas sobreventas.
          </Locked>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Importamos las fechas ocupadas de Airbnb y Booking automáticamente. Tocá la barra
              en el calendario para ver el detalle disponible. Cada plataforma lee tus fechas
              con su propia frecuencia.
            </p>
            <details className="rounded-lg bg-secondary/60 p-3 text-sm">
              <summary className="cursor-pointer font-semibold">¿Cómo lo conecto?</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>
                  <strong>Airbnb:</strong> Calendario → Disponibilidad → Conectar calendarios.
                  Copiá el enlace de Airbnb y pegalo abajo; pegá en Airbnb el enlace de Nos
                  Quedamos de esa unidad.
                </li>
                <li>
                  <strong>Booking:</strong> Extranet → Tarifas y disponibilidad → Sincronizar
                  calendarios. Mismo intercambio: exportar el de Booking, importar el nuestro.
                </li>
                <li>Repetilo para cada unidad publicada.</li>
              </ol>
            </details>
            <div className="divide-y">
              {plan.units.map((u) => {
                const link = origin + "/ical/" + u.token + ".ics"
                const feeds = plan.feeds.filter((f) => f.unit === u.id)
                return (
                  <div key={u.id} className="space-y-3 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <strong className="mr-auto">{u.name}</strong>
                      <button className="control text-xs" onClick={() => share(link)}>
                        {copied === link ? <Check size={14} /> : <Copy size={14} />}
                        {copied === link ? "Copiado" : "Copiar enlace para Airbnb/Booking"}
                      </button>
                    </div>
                    {feeds.map((f) => (
                      <div key={f.id} className="rounded-lg border p-3 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong>{sources[f.source]}</strong>
                          <span className="text-muted-foreground">
                            {f.error ? "" : ago(f.synced) + " · " + f.events + " eventos"}
                          </span>
                          <button
                            className="ml-auto text-muted-foreground"
                            aria-label="Desconectar calendario"
                            disabled={busy}
                            onClick={() =>
                              confirm("¿Desconectar este calendario?") &&
                              run(
                                () => updatePlan(p, "feed_remove", { id: f.id }),
                                "Calendario desconectado.",
                              )
                            }
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        {f.error && <p className="mt-1 text-destructive">{f.error}</p>}
                        {f.conflicts.length > 0 && (
                          <p className="mt-1 text-destructive">
                            Posible sobreventa: {sources[f.source]} tiene reservas que se
                            superponen con reservas de acá (
                            {f.conflicts.map((c) => c.start + " al " + c.end).join(", ")}).
                            Revisalas cuanto antes.
                          </p>
                        )}
                      </div>
                    ))}
                    <form
                      className="grid gap-2 sm:grid-cols-[170px_minmax(0,1fr)_auto]"
                      onSubmit={(e) => {
                        e.preventDefault()
                        const form = new FormData(e.currentTarget)
                        const target = e.currentTarget
                        void run(async () => {
                          const r = await updatePlan(p, "feed_add", {
                            unit: u.id,
                            source: String(form.get("source")),
                            url: String(form.get("url")).trim(),
                          })
                          if (typeof r !== "string") {
                            target.reset()
                            return syncNow(p)
                          }
                          return r
                        }, "Calendario conectado y sincronizado.")
                      }}
                    >
                      <select name="source" defaultValue="airbnb">
                        {Object.entries(sources).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                      <input
                        name="url"
                        type="url"
                        required
                        placeholder="Pegá el enlace .ics de Airbnb o Booking"
                        className="min-w-0"
                      />
                      <Button type="submit" disabled={busy}>
                        Conectar
                      </Button>
                    </form>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </section>

      <section className="sheet space-y-3">
        <h2 className="flex items-center gap-2">
          <CreditCard size={20} /> Cobro con tarjeta
        </h2>
        {!plan.pro ? (
          <Locked>
            <strong>Incluido en Pro.</strong> Tus huéspedes pagan la seña con tarjeta, débito o
            dinero en cuenta por Mercado Pago y la reserva se confirma sola, sin revisar
            comprobantes.
          </Locked>
        ) : plan.mercadoPago ? (
          <p className="flex items-center gap-2 text-sm">
            <Check size={16} className="text-link" /> Mercado Pago conectado: la seña se cobra
            y la reserva se confirma automáticamente.
          </p>
        ) : (
          <p className="text-sm">
            Conectá tu cuenta de Mercado Pago para cobrar la seña con tarjeta y confirmar las
            reservas solas.{" "}
            <a
              className="font-semibold text-link underline"
              href={"/panel/comunicaciones?p=" + p}
            >
              Conectar Mercado Pago
            </a>
          </p>
        )}
      </section>
    </div>
  )
}
