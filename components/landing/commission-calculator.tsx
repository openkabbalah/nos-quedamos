"use client"
import { useState } from "react"

const ars = (n: number) =>
  (n < 0 ? "−$ " : "$ ") + Math.round(Math.abs(n)).toLocaleString("es-AR")
const planes = { Base: 49000, Pro: 79000 } as const

function Field({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  min: number
  max: number
  step: number
  format: (n: number) => string
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3 text-sm text-[#484848]">
        {label}
        <strong className="text-base whitespace-nowrap text-[#222]">{format(value)}</strong>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[#0095B3]"
      />
    </label>
  )
}

// Calculadora de ahorro: misma fórmula que la tabla estática de la página.
export function CommissionCalculator({ cta }: { cta: string }) {
  const [reservas, setReservas] = useState(15)
  const [valor, setValor] = useState(350000)
  const [comision, setComision] = useState(15)
  const [directo, setDirecto] = useState(40)
  const [plan, setPlan] = useState<keyof typeof planes>("Pro")
  const [otros, setOtros] = useState(0)

  const facturacion = reservas * valor
  const actuales = facturacion * (comision / 100)
  const directas = Math.round(reservas * (directo / 100))
  const evitadas = directas * valor * (comision / 100)
  const mensual = evitadas - planes[plan] - otros
  const porReserva = valor * (comision / 100)
  const faltan = porReserva > 0 ? Math.ceil((planes[plan] + otros) / porReserva) : 0

  return (
    <div className="grid gap-8 rounded-3xl bg-white p-6 ring-1 ring-black/10 sm:p-8 lg:grid-cols-2">
      <div className="space-y-6">
        <Field
          label="Reservas por mes en Booking o Airbnb"
          value={reservas}
          onChange={setReservas}
          min={1}
          max={60}
          step={1}
          format={(n) => String(n)}
        />
        <Field
          label="Valor promedio de cada reserva"
          value={valor}
          onChange={setValor}
          min={50000}
          max={2000000}
          step={25000}
          format={ars}
        />
        <Field
          label="Comisión que pagás hoy"
          value={comision}
          onChange={setComision}
          min={3}
          max={25}
          step={0.5}
          format={(n) => n.toLocaleString("es-AR") + "%"}
        />
        <Field
          label="Porcentaje que pasaría a reserva directa"
          value={directo}
          onChange={setDirecto}
          min={0}
          max={100}
          step={5}
          format={(n) => n + "%"}
        />
        <Field
          label="Otros costos por mes (cobro, descuentos, publicidad)"
          value={otros}
          onChange={setOtros}
          min={0}
          max={500000}
          step={5000}
          format={ars}
        />
        <div className="flex items-center gap-3 text-sm text-[#484848]">
          Plan de Nos Quedamos
          {(Object.keys(planes) as (keyof typeof planes)[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlan(p)}
              aria-pressed={plan === p}
              className={
                "rounded-full px-4 py-1.5 font-semibold " +
                (plan === p ? "bg-[#222] text-white" : "bg-[#F7F7F7] text-[#222]")
              }
            >
              {p} · {ars(planes[p])}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-[#F7F7F7] p-6" aria-live="polite">
        <dl className="space-y-3 text-[#484848]">
          {(
            [
              ["Facturación mensual en plataformas", ars(facturacion)],
              ["Comisiones que pagás hoy", ars(actuales)],
              ["Reservas que pasarían a directas", String(directas)],
              ["Comisiones evitadas", ars(evitadas)],
              ["Abono " + plan, "− " + ars(planes[plan])],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-black/5 pb-3">
              <dt>{k}</dt>
              <dd className="font-semibold text-[#222]">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-sm text-[#484848]">Ahorro posible por mes</p>
        <p
          className={
            "text-4xl font-bold " + (mensual >= 0 ? "text-[#0095B3]" : "text-[#B3261E]")
          }
          style={{ letterSpacing: "-0.03em" }}
        >
          {ars(mensual)}
        </p>
        {mensual >= 0 ? (
          <p className="mt-1 text-[#484848]">
            {ars(mensual * 12)} en un año, si se mantienen estos números los 12 meses.
          </p>
        ) : (
          <p className="mt-1 text-[#484848]">
            Con estos números necesitás {faltan} reserva{faltan === 1 ? "" : "s"} directa
            {faltan === 1 ? "" : "s"} por mes para cubrir el abono.
          </p>
        )}
        <a
          href={cta}
          className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-[#05333D]"
        >
          Quiero empezar a ahorrar: probalo 15 días gratis
        </a>
        <p className="mt-4 text-xs text-[#717171]">
          Estimación orientativa. Supone que las reservas directas reemplazan reservas que
          habrían pagado comisión. No incluye impuestos.
        </p>
      </div>
    </div>
  )
}
