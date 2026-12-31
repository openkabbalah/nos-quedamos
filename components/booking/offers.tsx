import { ArrowDown, ShieldCheck } from "lucide-react"
import type { Property, Option } from "@/lib/booking"
import { pesos } from "@/lib/money"
import { dateRange } from "@/lib/offers"

const money = (s: string) => pesos(BigInt(s))
const days = ["", "lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
function condition(o: NonNullable<Property["offers"]>[number]) {
  const c = o.conditions
  switch (o.kind) {
    case "dates":
      return "Del " + dateRange({ from: c.from!, to: c.to! })
    case "long_stay":
      return "Desde " + c.min_nights + " noches"
    case "early":
      return "Reservá con al menos " + c.min_days + " días de anticipación"
    case "last_minute":
      return "Llegada dentro de " + c.max_days + " días"
    case "weekdays":
      return "Solo noches de " + c.days?.map((n) => days[n]).join(", ")
  }
}
export function Offers({ p, open }: { p: Property; open: () => void }) {
  if (!p.offers?.length) return null
  return (
    <section
      id="ofertas"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary px-5 py-4 text-sm"
    >
      <div>
        <strong className="text-[var(--ink)]">Promo disponible</strong>
        {p.offers.map((o, i) => (
          <p key={i}>
            {o.name} · {condition(o)} ·{" "}
            {o.kind === "dates"
              ? money(o.amount!) + " la noche"
              : (o.amount ? money(o.amount) : o.percent + "%") + " de descuento"}
          </p>
        ))}
      </div>
      <button
        onClick={open}
        className="rounded-full bg-primary px-4 py-2 font-semibold text-primary-foreground"
      >
        Ver fechas con promo
      </button>
    </section>
  )
}
export function Hint({ show }: { show: boolean }) {
  return (
    <p
      className={
        "mb-2 flex items-center justify-center gap-1 rounded-full border border-primary bg-white px-2 py-1 text-xs font-semibold text-[var(--ink)] " +
        (show ? "booking-hint" : "invisible")
      }
    >
      <ArrowDown size={15} /> Empezá acá: elegí tus fechas
    </p>
  )
}
export function Direct() {
  return (
    <div className="mt-3 flex items-start gap-2 text-xs leading-5">
      <ShieldCheck size={17} className="mt-0.5 shrink-0" />
      <p>
        <strong>Reservando acá</strong> · Sin comisiones ni cargos de plataforma. Hablás
        directo con los dueños.
      </p>
    </div>
  )
}
export function Badge({ name }: { name?: string }) {
  return name ? (
    <span className="pointer-events-none absolute top-3 left-3 z-10 max-w-[85%] truncate rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
      {name}
    </span>
  ) : null
}
export function Savings({ option: o }: { option: Option }) {
  const s = o.savings,
    c = o.comparison
  return (
    <>
      {s && (
        <div className="my-2 text-sm">
          <del className="text-muted-foreground">{money(s.before)}</del>
          <p className="font-semibold text-[var(--ink)]">
            Ahorrás {money(s.amount)} (-{s.percent.toLocaleString("es-AR")}%)
          </p>
          <p>{[o.promotion?.name, o.coupon?.code].filter(Boolean).join(" · ")}</p>
        </div>
      )}
      {c && (
        <p className="my-2 rounded-xl bg-secondary p-3 text-sm">
          Acá {money(o.total)} · En Booking/Airbnb aprox. {money(c.total)} · Ahorrás{" "}
          {money(c.amount)}
        </p>
      )}
    </>
  )
}
