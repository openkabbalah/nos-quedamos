import type { checkoutQr } from "@/lib/checkout-qr"
import { whatsappNumber } from "@/lib/phone"
import Image from "next/image"
import { ChevronDown, LockKeyhole, ShieldCheck, LoaderCircle } from "lucide-react"
import { Count } from "./feedback"
import { useState, useEffect, useRef } from "react"
import { Check, Copy, Clock, MessageCircle, Landmark, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  shortDate,
  type StayRequest,
  type Option,
  type Property,
  type Hold,
} from "@/lib/booking"
import { Badge, Savings } from "./offers"
import { pesos } from "@/lib/money"
import { nights } from "@/lib/dates"
import { party, Gallery } from "./property"

export const labels = ["Unidad y fechas", "Adicionales", "Tus datos", "Pago"]
export const field = "mt-1 block w-full rounded-xl border px-3 py-3 text-base"
export const card = "guest-card p-5 sm:p-7"
export const money = (value: string) => pesos(BigInt(value))

export function StepProgress({ step }: { step: number }) {
  return (
    <ol className="isolate mb-8 flex items-start justify-between gap-1 text-center text-xs sm:text-sm">
      {labels.map((title, i) => (
        <li
          key={title}
          className={
            "relative flex flex-1 flex-col items-center gap-2 " +
            (i < step ? "font-semibold text-primary" : "text-muted-foreground")
          }
        >
          {i > 0 && (
            <span className="absolute top-4 right-1/2 -z-10 h-0.5 w-full bg-secondary">
              <span
                className={
                  "progress-fill block h-full origin-left bg-primary " +
                  (i < step ? "scale-x-100" : "scale-x-0")
                }
              />
            </span>
          )}
          <span
            className={
              "relative grid size-9 place-items-center rounded-full border " +
              (i < step ? "bg-primary text-primary-foreground" : "bg-white")
            }
          >
            {i + 1 < step ? <Check className="step-pop" size={16} /> : i + 1}
          </span>
          {title}
        </li>
      ))}
    </ol>
  )
}

export function BookingSummary({
  r,
  p,
  option,
  final = false,
}: {
  r: StayRequest
  p: Property
  option?: Option
  final?: boolean
}) {
  const photo =
    p.types.find((t) => t.id === option?.units[0]?.typeId)?.photos?.[0] || p.gallery[0]
  return (
    <aside
      className={
        card +
        " space-y-4 text-sm lg:sticky lg:top-5 lg:max-h-[calc(100dvh-3rem)] lg:overflow-auto"
      }
    >
      {option && photo && (
        <Image
          unoptimized
          className="h-32 w-full rounded-2xl object-cover"
          width={400}
          height={200}
          src={photo}
          alt={option.units[0]?.name ?? ""}
        />
      )}
      <h2 className="text-2xl">Tu reserva</h2>
      <p className="font-medium text-primary">{p.name}</p>
      <div className="space-y-1">
        <p>
          Llegada · {shortDate(r.checkIn)} {p.arrival}
        </p>
        <p>
          Salida · {shortDate(r.checkOut)} {p.departure}
        </p>
        <p>
          {nights(r.checkIn, r.checkOut)} noche(s) · {party(r)}
        </p>
      </div>
      {!option ? (
        <p>Elegí una opción para ver el total y la seña.</p>
      ) : (
        <>
          <details className="border-y py-4" open>
            <summary className="cursor-pointer font-semibold">Desglose de tarifa</summary>
            {option.units.map((u) => (
              <div key={u.typeId} className="my-3">
                <strong>
                  {u.quantity} × {u.name}
                </strong>
                {u.nightly.map((n) => (
                  <div className="flex justify-between text-muted-foreground" key={n.date}>
                    <span>{shortDate(n.date)}</span>
                    {u.quantity > 1 ? u.quantity + " × " : ""}
                    {money(n.price)}
                  </div>
                ))}
                {u.surchargePerNight !== "0" && (
                  <p>Ocupación adicional por noche · {money(u.surchargePerNight)}</p>
                )}
              </div>
            ))}
            {[
              ["Alojamiento", option.lodging],
              ["Mascotas", option.petFee],
              ["Adicionales", option.extrasTotal],
              [option.promotion?.name, option.promotion?.discount],
              [option.coupon?.code, option.coupon?.discount],
            ].map(
              ([name, amount], i) =>
                amount &&
                amount !== "0" && (
                  <p className="flex justify-between gap-3" key={i}>
                    <span>{name}</span>
                    <span className="whitespace-nowrap">
                      {i >= 3 ? "−" : ""}
                      {money(amount)}
                    </span>
                  </p>
                ),
            )}
          </details>
          <Savings option={option} />
          <p className="flex justify-between text-xl font-semibold">
            <span>Total</span>
            <Count currency value={option.total} />
          </p>
          <p className="rounded-xl bg-secondary p-3 text-primary">
            Seña ({p.percent}% del alojamiento neto) · <strong>{money(option.deposit)}</strong>
          </p>
          <p>
            {final ? "A pagar en el alojamiento" : "Saldo en el alojamiento"} ·{" "}
            <strong>{money(option.balance)}</strong>
          </p>
        </>
      )}
    </aside>
  )
}

export function UnitCard({
  preferred,
  option,
  p,
  selected,
  choose,
}: {
  option: Option
  p: Property
  preferred: boolean
  selected: boolean
  choose: () => void
}) {
  return (
    <article className={card + (selected || preferred ? " ring-2 ring-primary" : "")}>
      {preferred && (
        <strong className="mb-3 inline-block text-[var(--ink)]">La que elegiste</strong>
      )}
      {option.units.length === 1 && option.units[0].available === 1 && (
        <p className="mb-2 text-sm font-semibold">¡Última disponible!</p>
      )}
      {option.units.map((u) => {
        const t = p.types.find((t) => t.id === u.typeId)
        return (
          <div key={u.typeId} className="mb-4">
            <div className="relative">
              <Badge name={option.promotion?.name} />
              <Gallery small name={u.name} photos={t?.photos?.length ? t.photos : p.gallery} />
            </div>
            <h3 className="mt-3 text-xl">
              {u.quantity} × {u.name}
            </h3>
            <p className="my-2 text-sm text-muted-foreground">
              Hasta {u.capacity} personas por unidad · {t?.beds}
            </p>
            {t?.description}
          </div>
        )
      })}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div>
          <Savings option={option} />
          <p className="text-xs">Total de la estadía</p>
          <strong className="text-xl">
            <Count currency value={option.total} />
          </strong>
        </div>
        <Button
          variant={selected ? "default" : "outline"}
          onClick={(e) => {
            e.stopPropagation()
            choose()
          }}
        >
          {selected ? (
            <>
              <Check />
              Elegida
            </>
          ) : (
            "Elegir"
          )}
        </Button>
      </div>
    </article>
  )
}

export function Additional({
  p,
  r,
  onChange,
}: {
  p: Property
  r: StayRequest
  onChange: (next: StayRequest) => void
}) {
  const kinds = { person: "persona", night: "noche", stay: "estadía", slot: "turno" }
  return (
    <div className={card + " grid gap-5"}>
      {p.extras.map((e) => {
        const chosen = r.extras.find((i) => i.id === e.id)
        const slots = e.slots.filter(
          (s) => s.date.slice(0, 10) >= r.checkIn && s.date.slice(0, 10) < r.checkOut,
        )
        const slot = slots.find((s) => s.id === chosen?.slotId) ?? slots[0]
        function change(quantity: number, slotId?: string) {
          const extras = r.extras.filter((i) => i.id !== e.id)
          if (quantity > 0) extras.push({ id: e.id, quantity, slotId })
          onChange({ ...r, extras })
        }
        return (
          <div className="border-b pb-4" key={e.id}>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor={e.id} className="font-medium">
                {e.name}
                <span className="block text-sm text-muted-foreground">
                  {money(e.price)} por {kinds[e.kind]}
                </span>
              </label>
              <input
                id={e.id}
                type="number"
                min={0}
                max={slot?.free ?? e.capacity ?? undefined}
                value={chosen?.quantity ?? 0}
                disabled={e.kind === "slot" && !slot}
                className="w-20 rounded-xl border p-3"
                onChange={(ev) =>
                  change(Math.max(0, Math.trunc(ev.target.valueAsNumber) || 0), slot?.id)
                }
              />
            </div>
            {e.kind === "slot" &&
              (slot ? (
                <select
                  aria-label={"Turno de " + e.name}
                  className={field}
                  value={slot.id}
                  onChange={(ev) => change(1, ev.target.value)}
                >
                  {slots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.date} · {s.free} disponibles
                    </option>
                  ))}
                </select>
              ) : (
                <p>Sin turnos disponibles</p>
              ))}
          </div>
        )
      })}
      <label>
        Cupón de descuento
        <input
          className={field}
          value={r.coupon ?? ""}
          onChange={(e) => onChange({ ...r, coupon: e.target.value })}
        />
      </label>
    </div>
  )
}

const countries = [
  ["54", "🇦🇷", "Argentina"],
  ["598", "🇺🇾", "Uruguay"],
  ["56", "🇨🇱", "Chile"],
  ["55", "🇧🇷", "Brasil"],
  ["595", "🇵🇾", "Paraguay"],
  ["591", "🇧🇴", "Bolivia"],
  ["51", "🇵🇪", "Perú"],
  ["57", "🇨🇴", "Colombia"],
  ["593", "🇪🇨", "Ecuador"],
  ["58", "🇻🇪", "Venezuela"],
  ["52", "🇲🇽", "México"],
  ["1", "🇺🇸", "Estados Unidos / Canadá"],
  ["34", "🇪🇸", "España"],
  ["39", "🇮🇹", "Italia"],
  ["33", "🇫🇷", "Francia"],
  ["49", "🇩🇪", "Alemania"],
  ["44", "🇬🇧", "Reino Unido"],
]
function Prefix({ suffix }: { suffix: string }) {
  const [code, set] = useState("54")
  const label = suffix ? "Prefijo de confirmación" : "Prefijo de WhatsApp"
  return (
    <div className={code ? "flex" : "grid w-24 grid-cols-1 gap-1"}>
      <div className="relative flex h-14 min-w-11 items-center justify-center gap-1 rounded-xl border border-stone-500 bg-white px-2 text-sm focus-within:ring-2">
        <span aria-hidden>
          {code ? countries.find(([n]) => n === code)?.[1] + " +" + code : "🌐"}
        </span>
        <ChevronDown size={14} aria-hidden />
        <select
          className="absolute inset-0 w-full cursor-pointer opacity-0"
          aria-label={label}
          name={code ? "prefix" + suffix : undefined}
          value={code ? "+" + code : ""}
          onChange={(e) => set(e.target.value.slice(1))}
        >
          {countries.map(([n, flag, country]) => (
            <option key={n} value={"+" + n}>
              {flag} +{n} {country}
            </option>
          ))}
          <option value="">Otro</option>
        </select>
      </div>
      {!code && (
        <input
          aria-label={label + " manual"}
          className="h-11 w-full rounded-xl border px-1"
          name={"prefix" + suffix}
          required
          pattern="\+[0-9]{1,4}"
          defaultValue="+"
        />
      )}
    </div>
  )
}

const provinces = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
]
const floating =
  "peer h-14 w-full rounded-xl border bg-white px-3 pt-4 text-base aria-invalid:border-destructive"
const caption =
  "pointer-events-none absolute top-1.5 left-3 text-xs text-muted-foreground transition-all peer-placeholder-shown:top-4 peer-placeholder-shown:text-base peer-focus:top-1.5 peer-focus:text-xs"
export function Contact({
  option,
  p,
  submit,
  busy,
}: {
  p: Property
  option?: Option
  submit: (form: FormData) => void
  busy: boolean
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [country, setCountry] = useState("Argentina")
  const [sendTo, setSendTo] = useState<string | null>(null)
  const local = !country.trim() || country.trim().toLowerCase() === "argentina"
  function validate(form: HTMLFormElement, changed?: string) {
    const data = new FormData(form)
    const text = (name: string) => String(data.get(name) ?? "").trim()
    const tel = (s: string) => whatsappNumber(text("prefix" + s), text("phone" + s))
    setSendTo(tel(""))
    const next: Record<string, string> = {}
    for (const input of form.querySelectorAll<HTMLInputElement>("input,select")) {
      const n = input.name
      if (
        changed &&
        changed !== n &&
        !(n in errors) &&
        !(n.endsWith("Again") && text(n)) &&
        !(changed.startsWith("prefix") && n.startsWith("phone") && text(n))
      )
        continue
      if (!text(n)) next[n] = "Completá este campo."
      else if (!input.validity.valid)
        next[n] = n.startsWith("prefix")
          ? "Usá + y el código del país."
          : "Revisá el formato del email."
      else if (n === "emailAgain" && text("email").toLowerCase() !== text(n).toLowerCase())
        next[n] = "Los emails no coinciden."
      else if (n === "phone" && !tel(""))
        next[n] =
          text("prefix") === "+54"
            ? "Revisá el número: característica y número, 10 dígitos en total."
            : "Revisá el número y el prefijo."
      else if (n === "phoneAgain" && tel("") !== tel("Again"))
        next[n] = "Los números de WhatsApp no coinciden."
      else if (n === "document") {
        const value = text(n).replace(/[\s.-]/g, "")
        const country = text("country").toLowerCase()
        if (!(country === "argentina" ? /^\d{7,8}$/ : /^[a-z0-9]{5,20}$/i).test(value))
          next[n] =
            country === "argentina"
              ? "El DNI lleva 7 u 8 números."
              : "Revisá el número de documento."
      }
    }
    setErrors(next)
    return !Object.keys(next).length
  }
  return (
    <form
      noValidate
      className={card + " grid gap-5 sm:grid-cols-2"}
      onBlur={(e) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)
          validate(e.currentTarget, e.target.name)
      }}
      onChange={(e) => {
        if (
          e.target instanceof HTMLSelectElement ||
          (e.target instanceof HTMLInputElement && Object.keys(errors).length)
        )
          validate(e.currentTarget, e.target.name)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        if (validate(e.currentTarget)) submit(new FormData(e.currentTarget))
        else {
          const form = e.currentTarget
          requestAnimationFrame(() =>
            form.querySelector<HTMLElement>("[aria-invalid=true],input:invalid")?.focus(),
          )
        }
      }}
    >
      <p className="text-sm text-muted-foreground sm:col-span-2">
        Usá un email y un WhatsApp donde podamos contactarte.
      </p>
      {[
        ["name", "Nombre", "given-name"],
        ["surname", "Apellido", "family-name"],
        ["email", "Email", "email"],
        ["emailAgain", "Confirmá tu email", "off"],
        ["phone", "WhatsApp", "tel-national"],
        ["phoneAgain", "Repetí el número", "off"],
      ].map(([name, label, auto]) => {
        const phone = name.startsWith("phone"),
          suffix = name.endsWith("Again") ? "Again" : ""
        const error = errors[name] || (phone ? errors["prefix" + suffix] : "")
        return (
          <div key={name} className={phone ? "sm:col-span-2" : ""}>
            {name === "phone" && (
              <p className="mb-3 text-sm">Característica y número. Ejemplo: 351 555 1234.</p>
            )}
            <div className="flex gap-2">
              {phone && <Prefix suffix={suffix} />}
              <label className="relative min-w-0 flex-1 self-end">
                <input
                  className={floating}
                  placeholder=" "
                  autoComplete={auto}
                  name={name}
                  required
                  maxLength={phone ? 20 : 200}
                  type={phone ? "tel" : name.startsWith("email") ? "email" : "text"}
                  aria-invalid={!!error}
                  aria-describedby={error ? name + "-error" : undefined}
                />
                <span className={caption}>{label}</span>
              </label>
            </div>
            {error && (
              <p id={name + "-error"} role="alert" className="mt-1 text-sm text-destructive">
                {error}
              </p>
            )}
            {name === "phone" && sendTo && !error && (
              <p className="mt-1 text-sm" aria-live="polite">
                Te vamos a escribir al <strong>{sendTo.replace(/^\+549/, "+54 9 ")}</strong>
              </p>
            )}
          </div>
        )
      })}
      {p.askGuestData && (
        <fieldset className="grid gap-5 sm:col-span-2 sm:grid-cols-2">
          <legend className="mb-3 text-sm">Datos para tu factura</legend>
          {(
            [
              ["country", "País", "country-name", 60],
              ["document", local ? "DNI" : "Pasaporte o documento", "off", 30],
              ["province", local ? "Provincia" : "Provincia o estado", "address-level1", 80],
              ["city", "Ciudad", "address-level2", 100],
              ["address", "Calle y número", "street-address", 160],
            ] as const
          ).map(([name, label, auto, max]) => (
            <div key={name} className={name === "address" ? "sm:col-span-2" : ""}>
              <label className="relative block">
                {name === "province" && local ? (
                  <select
                    className={floating}
                    name={name}
                    required
                    defaultValue=""
                    aria-invalid={!!errors[name]}
                  >
                    <option value="" disabled>
                      Elegí…
                    </option>
                    {provinces.map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    className={floating}
                    placeholder=" "
                    autoComplete={auto}
                    name={name}
                    required
                    maxLength={max}
                    {...(name === "country"
                      ? { value: country, onChange: (e) => setCountry(e.target.value) }
                      : {})}
                    aria-invalid={!!errors[name]}
                  />
                )}
                <span
                  className={
                    name === "province" && local
                      ? "pointer-events-none absolute top-1.5 left-3 text-xs text-muted-foreground"
                      : caption
                  }
                >
                  {label}
                </span>
              </label>
              {errors[name] && (
                <p role="alert" className="mt-1 text-sm text-destructive">
                  {errors[name]}
                </p>
              )}
            </div>
          ))}
        </fieldset>
      )}
      <label className="relative sm:col-span-2">
        <textarea
          placeholder=" "
          className={floating + " min-h-24 pt-6"}
          name="notes"
          maxLength={1200}
        />
        <span className={caption}>Comentarios adicionales</span>
      </label>
      <div className="flex flex-wrap gap-4 text-sm sm:col-span-2">
        <span className="flex items-center gap-1.5">
          <ShieldCheck size={17} />
          Sin comisiones
        </span>
        {p.acceptsCard && option && option.deposit !== "0" && (
          <span className="flex items-center gap-1.5">
            <LockKeyhole size={16} />
            Pago seguro con Mercado Pago
          </span>
        )}
        {p.policies && (
          <details className="basis-full">
            <summary className="cursor-pointer underline underline-offset-4">
              Política de cancelación
            </summary>
            <p className="mt-2 whitespace-pre-line">{p.policies}</p>
          </details>
        )}
      </div>
      <Button className="min-h-13 rounded-full sm:col-span-2" disabled={busy} aria-busy={busy}>
        {busy ? (
          <>
            <LoaderCircle className="motion-safe:animate-spin" />
            Preparando el pago…
          </>
        ) : (
          <>
            Continuar al pago
            <ChevronRight />
          </>
        )}
      </Button>
    </form>
  )
}
export function CountdownBanner({ expiresAt }: { expiresAt: string }) {
  const [remaining, set] = useState(0)
  useEffect(() => {
    const tick = () => set(Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [expiresAt])
  return (
    <div
      className={
        "flex items-center gap-3 rounded-xl p-4 " +
        (remaining > 0 && remaining <= 60
          ? "last-minute bg-amber-100 text-amber-950"
          : "bg-secondary text-primary")
      }
    >
      <Clock className="shrink-0" />
      <p>
        Tu lugar está reservado. Tenés{" "}
        <strong className="tabular-nums">
          {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
        </strong>{" "}
        para completar el pago.
      </p>
    </div>
  )
}
export function CopyField({ label, value }: { label: string; value: string }) {
  const [status, set] = useState("Copiar")
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <div className="flex flex-wrap justify-between gap-2 rounded-xl border p-3 text-sm">
      <div>
        {label}
        <strong className="block select-all break-all">{value}</strong>
      </div>
      <button
        className="flex items-center gap-1 text-primary"
        type="button"
        aria-live="polite"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            window.clearTimeout(timer.current)
            set("¡Copiado!")
            timer.current = window.setTimeout(() => set("Copiar"), 1500)
          } catch {
            set("Copiá manualmente")
          }
        }}
      >
        {status === "¡Copiado!" ? <Check size={15} /> : <Copy size={15} />}
        {status}
      </button>
    </div>
  )
}

export type Method = "transfer" | "whatsapp" | "mercadopago" | "voucher"
export function Payment({
  qr,
  p,
  hold,
  option,
  busy,
  submit,
  reset,
}: {
  p: Property
  hold: Hold
  qr?: ReturnType<typeof checkoutQr>
  option: Option
  busy: boolean
  submit: (m: Method, f: FormData) => void
  reset: () => void
}) {
  const bank = hold.cbu || hold.alias
  const [method, set] = useState<Method>(
    bank ? "transfer" : hold.mercadoPago ? "mercadopago" : "whatsapp",
  )
  const [expired, expire] = useState(false)
  useEffect(() => {
    const id = setTimeout(
      () => expire(true),
      Math.max(0, Date.parse(hold.expiresAt) - Date.now()),
    )
    return () => clearTimeout(id)
  }, [hold])
  if (qr && hold.mercadoPago)
    return (
      <section
        className={card + " grid justify-items-center gap-4 text-center"}
        aria-label="Pago con Mercado Pago"
      >
        {expired ? (
          <p role="status">
            Venció el tiempo de pago. Si ya pagaste, esperá la confirmación por correo antes de
            volver a reservar.
          </p>
        ) : (
          <>
            <CountdownBanner expiresAt={hold.expiresAt} />
            <h2>Seña de {money(option.deposit)}</h2>
            <p className="max-w-sm text-sm">
              Escaneá el QR con la cámara del celular y completá el pago en Mercado Pago.
            </p>
            <Image
              unoptimized
              src={qr.image}
              width={248}
              height={248}
              className="h-auto max-w-full rounded-xl border bg-white"
              alt="QR para abrir esta seña en Mercado Pago"
            />
            <p role="status" className="flex items-center gap-2 font-semibold">
              <Clock aria-hidden size={18} />
              Esperando pago
            </p>
            <p className="text-sm">
              Esta pantalla se actualiza sola. Si ya pagaste, no vuelvas a pagar.
            </p>
            <Button asChild className="w-full">
              <a href={qr.checkout} rel="noreferrer">
                Pagar con Mercado Pago
              </a>
            </Button>
          </>
        )}
      </section>
    )
  if (expired)
    return (
      <section className={card}>
        <h2 className="mb-4">Venció el tiempo de pago.</h2>
        <Button onClick={reset}>Volver a buscar</Button>
      </section>
    )
  return (
    <form
      className={card + " grid gap-4"}
      onSubmit={(e) => {
        e.preventDefault()
        submit(method, new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter))
      }}
    >
      <CountdownBanner expiresAt={hold.expiresAt} />
      <div className="flex flex-wrap gap-2">
        {Number(option.deposit) > 0 && (
          <Button
            type="button"
            variant={method === "voucher" ? "default" : "outline"}
            onClick={() => set("voucher")}
          >
            Voucher
          </Button>
        )}
        {hold.mercadoPago && (
          <Button
            type="button"
            variant={method === "mercadopago" ? "default" : "outline"}
            onClick={() => set("mercadopago")}
          >
            Mercado Pago
          </Button>
        )}
        {bank && (
          <Button
            type="button"
            variant={method === "transfer" ? "default" : "outline"}
            onClick={() => set("transfer")}
          >
            <Landmark />
            Transferencia
          </Button>
        )}
        {p.whatsapp && (
          <Button
            type="button"
            variant={method === "whatsapp" ? "default" : "outline"}
            onClick={() => set("whatsapp")}
          >
            <MessageCircle />
            WhatsApp
          </Button>
        )}
      </div>
      {method === "voucher" ? (
        <label>
          Pagá la seña de {money(option.deposit)} con tu código de regalo
          <input required className={field} name="gift" />
        </label>
      ) : method === "mercadopago" ? (
        <p>
          Pagá {money(option.deposit)} de seña. Te mandamos la confirmación por correo cuando
          se acredite el pago.
        </p>
      ) : method === "transfer" ? (
        <>
          <h3>Transferí {money(option.deposit)} de seña</h3>
          {p.notes && <p className="text-sm">{p.notes}</p>}
          {hold.alias && <CopyField label="Alias" value={hold.alias} />}
          {hold.cbu && <CopyField label="CBU" value={hold.cbu} />}
          <label className="text-sm">
            Comprobante opcional (JPG, PNG o PDF, hasta 5 MB)
            <input
              className={field + " file:mr-2 file:font-medium"}
              type="file"
              name="receipt"
              accept="image/jpeg,image/png,application/pdf"
            />
          </label>
          <label>
            <input type="checkbox" name="declared" required /> Declaro haber transferido{" "}
            {money(option.deposit)} en concepto de seña.
          </label>
        </>
      ) : (
        <p>Creá la reserva pendiente y coordiná la seña con el alojamiento por WhatsApp.</p>
      )}
      <details>
        <summary className="cursor-pointer">Términos y privacidad</summary>
        <p>{p.policies}</p>
        <p>{p.privacy}</p>
      </details>
      <label>
        <input type="checkbox" name="terms" required /> Acepto los términos y condiciones.
      </label>
      <Button disabled={busy} aria-busy={busy}>
        {busy ? (
          <>
            <LoaderCircle className="motion-safe:animate-spin" />
            Procesando…
          </>
        ) : method === "voucher" ? (
          "Canjear voucher"
        ) : method === "mercadopago" ? (
          "Pagar con Mercado Pago"
        ) : method === "transfer" ? (
          "Confirmar transferencia"
        ) : (
          "Reservar por WhatsApp"
        )}
      </Button>
      {method === "mercadopago" && hold.mercadoPago && (
        <Button type="submit" name="qr" value="1" variant="outline" disabled={busy}>
          Mostrar QR para pagar desde el celular
        </Button>
      )}
    </form>
  )
}
