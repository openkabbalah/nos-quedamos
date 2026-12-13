import { useState, useEffect } from "react"
import { Check, Copy, Clock, MessageCircle, Landmark, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  shortDate,
  type StayRequest,
  type Option,
  type Property,
  type Hold,
} from "@/lib/booking"
import { pesos } from "@/lib/money"
import { nights } from "@/lib/dates"
import { party, Gallery } from "./property"

export const labels = ["Unidad y fechas", "Adicionales", "Tus datos", "Pago"]
export const field = "mt-1 block w-full rounded-xl border px-3 py-3 text-base"
export const card = "rounded-lg border bg-card p-4 sm:p-6"
export const money = (value: string) => pesos(BigInt(value))

export function StepProgress({ step }: { step: number }) {
  return (
    <ol className="mb-8 flex items-start justify-between gap-1 text-center text-xs sm:text-sm">
      {labels.map((title, i) => (
        <li
          key={title}
          className={
            "relative flex flex-1 flex-col items-center gap-2 " +
            (i < step ? "font-semibold text-primary" : "text-muted-foreground")
          }
        >
          {i > 0 && <span className="absolute top-4 right-1/2 -z-10 w-full border-t-2" />}
          <span
            className={
              "grid size-9 place-items-center rounded-full border " +
              (i < step ? "bg-primary text-white" : "bg-white")
            }
          >
            {i + 1 < step ? <Check size={16} /> : i + 1}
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
  return (
    <aside
      className={
        card +
        " space-y-4 text-sm lg:sticky lg:top-5 lg:max-h-[calc(100dvh-3rem)] lg:overflow-auto"
      }
    >
      <h2 className="text-xl">Tu reserva</h2>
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
          <p className="flex justify-between text-xl font-semibold">
            <span>Total</span>
            {money(option.total)}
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
  option,
  p,
  selected,
  choose,
}: {
  option: Option
  p: Property
  selected: boolean
  choose: () => void
}) {
  return (
    <article className={card + (selected ? " ring-2 ring-primary" : "")}>
      {option.units.map((u) => {
        const t = p.types.find((t) => t.id === u.typeId)
        return (
          <div key={u.typeId} className="mb-4">
            <Gallery small name={u.name} photos={t?.photos?.length ? t.photos : p.gallery} />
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
          <p className="text-xs">Total de la estadía</p>
          <strong className="text-xl">{money(option.total)}</strong>
        </div>
        <Button variant={selected ? "default" : "outline"} onClick={choose}>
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

export function Contact({
  submit,
  busy,
}: {
  submit: (form: FormData) => void
  busy: boolean
}) {
  return (
    <form
      className={card + " grid gap-4 sm:grid-cols-2"}
      onSubmit={(e) => {
        e.preventDefault()
        submit(new FormData(e.currentTarget))
      }}
    >
      {[
        ["name", "Nombre"],
        ["surname", "Apellido"],
        ["email", "Email"],
        ["emailAgain", "Confirmá tu email"],
      ].map(([name, label]) => (
        <label key={name}>
          {label}
          <input
            className={field}
            name={name}
            required
            maxLength={200}
            type={name.startsWith("email") ? "email" : "text"}
          />
        </label>
      ))}
      <p className="text-sm sm:col-span-2">Poné el número tal como aparece en WhatsApp.</p>
      {["", "Again"].map((suffix) => (
        <div key={suffix}>
          <label htmlFor={"phone" + suffix}>
            {suffix ? "Confirmá tu WhatsApp" : "WhatsApp"}
          </label>
          <div className="flex gap-1">
            <input
              aria-label={"Prefijo " + suffix}
              className={field + " max-w-20"}
              name={"prefix" + suffix}
              defaultValue="+54"
              required
              pattern="\+[0-9]{1,4}"
            />
            <input
              className={field + " min-w-0"}
              id={"phone" + suffix}
              type="tel"
              name={"phone" + suffix}
              required
              maxLength={20}
            />
          </div>
        </div>
      ))}
      <label className="sm:col-span-2">
        Comentarios adicionales
        <textarea className={field} name="notes" maxLength={1200} />
      </label>
      <Button className="sm:col-span-2" disabled={busy}>
        Continuar al pago
        <ChevronRight />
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
    <div className="flex items-center gap-3 rounded-xl bg-secondary p-4 text-primary">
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
  return (
    <div className="flex flex-wrap justify-between gap-2 rounded-xl border p-3 text-sm">
      <div>
        {label}
        <strong className="block select-all break-all">{value}</strong>
      </div>
      <button
        className="flex items-center gap-1 text-primary"
        type="button"
        onClick={() =>
          navigator.clipboard.writeText(value).then(
            () => set("Copiado"),
            () => set("Copiá manualmente"),
          )
        }
      >
        <Copy size={15} />
        {status}
      </button>
    </div>
  )
}

export type Method = "transfer" | "whatsapp" | "mercadopago" | "voucher"
export function Payment({
  p,
  hold,
  option,
  busy,
  submit,
  reset,
}: {
  p: Property
  hold: Hold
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
        submit(method, new FormData(e.currentTarget))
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
      <Button disabled={busy}>
        {method === "voucher"
          ? "Canjear voucher"
          : method === "mercadopago"
            ? "Pagar con Mercado Pago"
            : method === "transfer"
              ? "Confirmar transferencia"
              : "Reservar por WhatsApp"}
      </Button>
    </form>
  )
}
