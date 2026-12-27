"use client"
import { noAvailability } from "@/lib/availability-watch"
import dynamic from "next/dynamic"
import { paymentResult, type Result } from "@/app/(public)/[slug]/result"
import type { checkoutQr } from "@/lib/checkout-qr"
import { useState, useEffect } from "react"
import { Celebration, DrawCheck, prepareSound } from "./feedback"
import { guestTheme } from "@/lib/guest-theme"
import { ArrowLeft, ChevronRight } from "lucide-react"
import { begin, search, finish, preference, redeem } from "@/app/(public)/[slug]/actions"
import type { Property, StayRequest, Option, Hold, Template } from "@/lib/booking"
import { bookingOptions, shortDate, templates } from "@/lib/booking"
import { Badge, Offers, Savings } from "./offers"
import { TemplateView } from "./templates"
import { Button } from "@/components/ui/button"
import { DateRangeModal, type Tab } from "./selectors"
import { Branding, Gallery, Details, SearchCard, party } from "./property"
import {
  StepProgress,
  BookingSummary,
  Additional,
  Contact,
  Payment,
  UnitCard,
  labels,
  card,
  money,
  type Method,
} from "./checkout"

const PaymentResult = dynamic(() => import("./payment-result").then((m) => m.PaymentResult))

function sameUnits(a: Option, b: Option) {
  return (
    a.units.length === b.units.length &&
    a.units.every(
      (u, i) => u.typeId === b.units[i].typeId && u.quantity === b.units[i].quantity,
    )
  )
}

export function Booking({
  property: p,
  watches = false,
  demo = false,
  panel,
  initial,
  retry,
}: {
  watches?: boolean
  property: Property
  demo?: boolean
  panel?: string
  initial?: Partial<StayRequest>
  retry?: { hold: Hold; selected: Option }
}) {
  const [step, setStep] = useState(retry ? 4 : 0)
  const [r, setRequest] = useState<StayRequest>({
    propertyId: p.id,
    checkIn: "",
    checkOut: "",
    adults: 2,
    children: 0,
    babies: 0,
    pets: 0,
    extras: [],
    ...initial,
  })
  const [picked, pick] = useState<Property["types"][number]>()
  const [started, start] = useState(false)
  const hint = !started && !r.checkIn
  const [modal, setModal] = useState<{ tab: Tab; explore: boolean }>()
  const [options, setOptions] = useState<Option[]>([])
  const [selected, select] = useState<Option | undefined>(retry?.selected)
  const [remaining, setRemaining] = useState("0")
  const [hold, setHold] = useState<Hold | undefined>(retry?.hold)
  const [qr, setQr] = useState<ReturnType<typeof checkoutQr>>()
  const [outcome, setOutcome] = useState<Result>()
  useEffect(() => {
    if (!qr || !hold) return
    let stop = false
    let timer: ReturnType<typeof setTimeout>
    async function poll() {
      const next = await paymentResult(p.slug, qr!.reference).catch(() => null)
      if (stop) return
      if (next && next.status !== "pending") {
        setOutcome(next)
        return
      }
      if (Date.now() < Date.parse(hold!.expiresAt) + 30000) timer = setTimeout(poll, 4000)
    }
    timer = setTimeout(poll, 3000)
    return () => {
      stop = true
      clearTimeout(timer)
    }
  }, [qr, hold, p.slug])
  const [method, setMethod] = useState<Method>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [dirty, setDirty] = useState(false)
  const [look, setLook] = useState<Template>(p.template ?? "clasica")
  // En el celular, al volver de la app del banco el navegador puede recargar la
  // pestaña: sin esto el huésped pierde los datos de la seña con la unidad bloqueada.
  const saved = "checkout:" + p.slug
  function forget() {
    try {
      sessionStorage.removeItem(saved)
    } catch {
      // El navegador puede bloquear el almacenamiento de sesión.
    }
  }
  useEffect(() => {
    if (demo || retry) return
    // Después de hidratar, para que el servidor y el cliente pinten lo mismo.
    const timer = setTimeout(() => {
      try {
        const last = JSON.parse(sessionStorage.getItem(saved) ?? "null")
        if (!last || !(Date.parse(last.hold.expiresAt) > Date.now())) return
        setRequest(last.r)
        select(last.selected)
        setHold(last.hold)
        setStep(4)
      } catch {
        // Sin almacenamiento o con datos viejos se empieza de cero.
      }
    })
    return () => clearTimeout(timer)
  }, [demo, retry, saved])
  function go(n: number) {
    setError("")
    setStep(n)
    window.scrollTo(0, 0)
  }
  function open(tab: Tab, explore = false, unit?: Property["types"][number]) {
    start(true)
    if (unit) pick(unit)
    setError("")
    if (!r.checkIn) tab = "Llegada"
    setModal({ tab, explore })
  }
  async function run(action: () => Promise<void>, message: string) {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      await action()
    } catch {
      setError(message)
    } finally {
      setBusy(false)
    }
  }
  function unitPrice(t: Property["types"][number]) {
    if (!r.checkOut) return null
    const quote = options.find(
      (o) => o.units.length === 1 && o.units[0].typeId === t.id && o.units[0].quantity === 1,
    )
    return quote ? (
      <>
        <Savings option={quote} />
        <strong>{money(quote.total)} por la estadía</strong>
      </>
    ) : (
      <span>Consultá disponibilidad para tu grupo</span>
    )
  }
  function matches(o: Option) {
    return o.units.some((u) => u.typeId === picked?.id)
  }
  function lookup(value = r) {
    if (!value.checkIn || !value.checkOut) return open("Llegada")
    const input = { ...value, extras: [], coupon: "" }
    void run(async () => {
      const found = await search(input)
      if (!found.length) {
        if (watches && !demo && !modal) setModal({ tab: "Huéspedes", explore: false })
        return setError(noAvailability)
      }
      setRequest(input)
      setModal(undefined)
      setOptions(
        picked ? found.sort((a, b) => Number(matches(b)) - Number(matches(a))) : found,
      )
      select(undefined)
      setDirty(false)
      go(1)
    }, "No pudimos consultar esas fechas. Volvé a intentar.")
  }
  function updateExtras(advance: boolean) {
    void run(async () => {
      const found = (await search(r)).find((o) => selected && sameUnits(o, selected))
      if (!found) return setError("Cambió la disponibilidad. Volvé a buscar.")
      select(found)
      setDirty(false)
      if (found.couponStatus === "ineligible")
        return setError("El cupón no aplica. Revisá el código o borralo para continuar.")
      if (advance) go(3)
    }, "Revisá las cantidades y los cupos disponibles.")
  }
  function reserve(form: FormData) {
    if (demo) return go(4)
    if (!selected) return
    void run(async () => {
      const result = await begin(r, selected.ref, form)
      if (!result)
        return setError(
          "Revisá que coincidan los emails y los números de WhatsApp con su prefijo.",
        )
      setQr(undefined)
      setHold(result)
      try {
        sessionStorage.setItem(saved, JSON.stringify({ hold: result, selected, r }))
      } catch {
        // El navegador puede bloquear el almacenamiento de sesión.
      }
      go(4)
    }, "Cambió la disponibilidad o no se pudo bloquear la unidad. Volvé a consultar.")
  }
  const url =
    "https://wa.me/" +
    (p.whatsapp ?? "").replace(/\D/g, "") +
    "?text=" +
    encodeURIComponent(
      "Hola, mi reserva " +
        hold?.code +
        " en " +
        p.name +
        " es del " +
        r.checkIn +
        " al " +
        r.checkOut +
        " para " +
        party(r) +
        ". " +
        selected?.units.map((u) => u.quantity + " × " + u.name).join(", ") +
        ". Total " +
        money(selected?.total ?? "0") +
        ", seña " +
        money(selected?.deposit ?? "0") +
        ".",
    )
  function confirm(m: Method, form: FormData) {
    if (!hold || busy) return
    const win = m === "whatsapp" ? window.open("about:blank", "_blank") : null
    if (win) win.opener = null
    void run(async () => {
      try {
        if (m === "voucher") {
          setRemaining(await redeem(hold.token, form))
          forget()
          setMethod(m)
          go(5)
          return
        }
        if (m === "mercadopago") {
          const checkout = await preference(hold.token, form)
          try {
            sessionStorage.setItem(
              "mp:" + p.slug,
              JSON.stringify({
                hold: { ...hold, alias: null, cbu: null, mercadoPago: true },
                selected,
                r,
              }),
            )
          } catch {
            // El navegador puede bloquear el almacenamiento de sesión.
          }
          if ("image" in checkout) setQr(checkout)
          else window.location.assign(checkout.checkout)
          return
        }
        const result = await finish(hold.token, m, form)
        if (!result) {
          win?.close()
          return setError(
            "No pudimos subir el comprobante. Verificá el formato y tamaño o continuá sin archivo.",
          )
        }
        forget()
        setMethod(m)
        go(5)
        if (win) win.location.href = url
      } catch (e) {
        win?.close()
        throw e
      }
    }, "No se pudo confirmar la reserva. Verificá que el bloqueo siga vigente.")
  }
  if (qr && outcome)
    return <PaymentResult property={p} initial={outcome} reference={qr.reference} />
  const style = guestTheme(p)
  return (
    <div
      onPointerDownCapture={demo ? undefined : prepareSound}
      onKeyDownCapture={demo ? undefined : prepareSound}
      style={style}
      className="guest [&_button:enabled]:cursor-pointer"
    >
      {demo && (
        <aside className="sticky top-0 z-40 bg-stone-900 px-4 py-3 text-center text-sm text-white">
          Vista previa preparada por Nos Quedamos para {p.name}. No es la página oficial y no
          acepta reservas.
          {panel && (
            <a href={panel} className="ml-3 font-semibold underline">
              Ver mi panel →
            </a>
          )}
          {step === 0 && (
            <span className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
              <span className="mr-1 text-white/70">Probá los diseños:</span>
              {(Object.keys(templates) as Template[]).map((k) => (
                <button
                  key={k}
                  onClick={() => {
                    setLook(k)
                    window.scrollTo(0, 0)
                  }}
                  aria-pressed={look === k}
                  className={
                    "rounded-full px-3 py-1 text-xs font-semibold " +
                    (look === k ? "bg-white text-stone-900" : "bg-white/15 text-white")
                  }
                >
                  {templates[k][0]}
                  {k !== "clasica" && " · Pro"}
                </button>
              ))}
            </span>
          )}
        </aside>
      )}
      <Branding p={p} />
      {demo ? (
        <p className="text-center font-semibold text-primary">Así reservarían tus huéspedes</p>
      ) : (
        Object.values(bookingOptions(p)).some(Boolean) && (
          <nav aria-label="Reservas adicionales">
            <a className="block text-center text-sm underline" href={"/" + p.slug + "/extras"}>
              Más formas de reservar
            </a>
          </nav>
        )
      )}
      <main className="mx-auto max-w-[1200px] px-4 pt-5 pb-20 sm:px-7 sm:pt-9">
        {step === 0 && <Offers p={p} open={() => open("Llegada")} />}
        {modal && (
          <DateRangeModal
            watches={watches && !demo}
            initial={modal.tab}
            property={p}
            request={r}
            explore={modal.explore}
            onClose={() => {
              if (!busy) {
                setModal(undefined)
                setError("")
              }
            }}
            apply={lookup}
            unit={picked?.name}
            busy={busy}
            error={error}
            clear={() => setError("")}
          />
        )}
        {step === 0 && look !== "clasica" ? (
          <>
            <TemplateView
              template={look}
              price={unitPrice}
              p={p}
              r={r}
              open={open}
              hint={hint}
              submit={() => lookup()}
              busy={busy}
              error={modal ? "" : error}
              demo={demo}
            />
          </>
        ) : step === 0 ? (
          <div className="grid items-start gap-5 lg:grid-cols-[360px_1fr] lg:gap-9">
            <h2 className="sr-only">Página de reservas</h2>
            <div className="lg:col-start-2 lg:row-start-1">
              <Gallery name={p.name} photos={p.gallery} video={p.video} />
              {!!p.types.length && (
                <section className="mt-5 grid gap-4 sm:grid-cols-2">
                  {p.types.map((t) => (
                    <article key={t.id} className={card}>
                      <div className="relative">
                        <Badge name={p.offers?.[0]?.name} />
                        {t.photos?.length ? (
                          <Gallery small name={t.name ?? ""} photos={t.photos} />
                        ) : null}
                      </div>
                      <button
                        className="mt-3 text-left font-semibold text-[var(--ink)] underline underline-offset-4"
                        onClick={() => open("Llegada", false, t)}
                      >
                        {t.name}
                      </button>
                      <p>
                        Hasta {t.capacity} personas · {t.beds}
                      </p>
                      <p>{t.description}</p>
                      <p>{t.amenities?.join(" · ")}</p>
                      {unitPrice(t) ??
                        (t.price && (
                          <strong>
                            Desde {money(t.price)} por noche {demo && "· Tarifa estimada"}
                          </strong>
                        ))}
                    </article>
                  ))}
                </section>
              )}
            </div>
            <div className="lg:col-start-1 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-6">
              <SearchCard
                p={p}
                request={r}
                open={open}
                hint={hint}
                submit={() => lookup()}
                busy={busy}
                error={modal ? "" : error}
              />
            </div>
            <div className="lg:col-start-2 lg:row-start-2">
              <Details p={p} />
            </div>
          </div>
        ) : (
          <>
            {step < 5 && <StepProgress step={step} />}
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_350px]">
              <div className="min-w-0 space-y-4">
                {step < 4 && (
                  <button
                    className="flex items-center gap-2 text-sm text-primary"
                    disabled={busy}
                    onClick={() => {
                      if (step === 2) {
                        select(undefined)
                        setRequest({ ...r, extras: [], coupon: "" })
                        setDirty(false)
                      }
                      go(step - 1)
                    }}
                  >
                    <ArrowLeft size={16} />
                    {step === 1 ? "Cambiar fechas o huéspedes" : "Volver"}
                  </button>
                )}
                {step !== 5 && <h1 className="text-4xl">{labels[step - 1]}</h1>}
                {step === 1 && (
                  <>
                    <p>
                      {shortDate(r.checkIn)} — {shortDate(r.checkOut)} · {party(r)}
                    </p>
                    {picked && !options.some(matches) && (
                      <p role="status" className="rounded-2xl bg-secondary p-4">
                        {picked.name} no está disponible para estas fechas y huéspedes. Mirá
                        las otras opciones.
                      </p>
                    )}
                    {options.map((o, index) => (
                      <UnitCard
                        key={o.ref}
                        preferred={index === 0 && matches(o)}
                        option={o}
                        p={p}
                        selected={selected?.ref === o.ref}
                        choose={() => {
                          select(o)
                          go(2)
                        }}
                      />
                    ))}
                  </>
                )}
                {step === 2 && (
                  <>
                    <fieldset disabled={busy}>
                      <Additional
                        p={p}
                        r={r}
                        onChange={(v) => {
                          setRequest(v)
                          setDirty(true)
                          setError("")
                        }}
                      />
                    </fieldset>
                    <div className="flex flex-wrap justify-between gap-2">
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => updateExtras(false)}
                      >
                        Aplicar cambios
                      </Button>
                      <Button disabled={busy} onClick={() => updateExtras(true)}>
                        Continuar
                        <ChevronRight />
                      </Button>
                    </div>
                    {dirty && (
                      <p className="text-sm">Aplicá los cambios para actualizar el total.</p>
                    )}
                    {!dirty && selected?.couponStatus === "applied" && <p>Cupón aplicado</p>}
                    {!dirty && selected?.couponStatus === "not_better" && (
                      <p>Conservamos la promoción que te da el mayor ahorro.</p>
                    )}
                  </>
                )}
                {step === 3 && (
                  <Contact option={selected} p={p} submit={reserve} busy={busy} />
                )}
                {demo && step === 4 && (
                  <section className={card}>
                    <h2>Fin de la vista previa</h2>
                    <p>
                      No se guardaron tus datos ni se bloqueó una unidad. El pago está
                      deshabilitado.
                    </p>
                    <Button onClick={() => go(0)}>Volver al inicio</Button>
                  </section>
                )}
                {!demo && step === 4 && hold && selected && (
                  <Payment
                    qr={qr}
                    p={p}
                    hold={hold}
                    option={selected}
                    busy={busy}
                    submit={confirm}
                    reset={() => go(0)}
                  />
                )}
                {error && (
                  <p role="alert" className="rounded-xl bg-white p-3 text-destructive">
                    {error}
                  </p>
                )}
                {step === 5 && (
                  <section className={card + " space-y-4"}>
                    {!demo && <Celebration code={hold?.code} color={p.color} />}
                    <DrawCheck className="text-primary" size={36} />
                    <h1 aria-live="polite" className="text-2xl">
                      {method === "voucher"
                        ? "Reserva confirmada"
                        : "Pendiente de verificación"}
                    </h1>
                    <p>
                      Recibimos tu reserva. Guardá el código <strong>{hold?.code}</strong>.
                    </p>
                    <p>
                      {method === "voucher"
                        ? "Saldo del voucher " + money(remaining)
                        : method === "transfer"
                          ? "El alojamiento va a verificar tu transferencia y confirmar la reserva."
                          : "Coordiná el pago con el alojamiento para confirmar tu reserva."}
                    </p>
                    {p.whatsapp && (
                      <Button asChild>
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          {method === "transfer"
                            ? "Enviar comprobante por WhatsApp"
                            : "Abrir WhatsApp"}
                        </a>
                      </Button>
                    )}
                  </section>
                )}
              </div>
              <BookingSummary r={r} p={p} option={selected} final={step === 5} />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
