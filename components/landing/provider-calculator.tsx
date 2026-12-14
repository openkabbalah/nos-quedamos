"use client"
import { useState } from "react"
import { ars, plans } from "./site"

const fields = [
  ["abono", "Abono mensual del otro proveedor ($)"],
  ["comision", "Comisión del otro proveedor (%)"],
  ["reservas", "Reservas por mes"],
  ["valor", "Valor promedio de cada reserva ($)"],
  ["otros", "Otros cargos mensuales del proveedor ($)"],
] as const

export function ProviderCalculator() {
  const [values, setValues] = useState({
    abono: "",
    comision: "",
    reservas: "10",
    valor: "300000",
    otros: "0",
  })
  const [plan, setPlan] = useState<keyof typeof plans>("pro")
  const missing = fields.some(([key]) => values[key].trim() === "")
  const invalid = fields.some(([key]) => {
    const n = Number(values[key])
    return (
      !Number.isFinite(n) ||
      n < 0 ||
      (key === "comision" && n > 100) ||
      (key === "reservas" && !Number.isInteger(n))
    )
  })
  const revenue = Number(values.reservas) * Number(values.valor)
  const fees = Math.round(revenue * Number(values.comision)) / 100
  const total = Math.round((Number(values.abono) + fees + Number(values.otros)) * 100) / 100
  const selected = plans[plan]
  const diff = total - selected.price
  const cheaper = diff > 0 ? "Nos Quedamos" : "Tu otro proveedor"

  return (
    <div className="grid gap-8 rounded-3xl bg-white p-6 ring-1 ring-black/10 sm:p-8 lg:grid-cols-2">
      <div className="space-y-5">
        {fields.map(([key, label]) => (
          <label key={key} className="block text-sm text-[#484848]">
            {label}
            <input
              type="number"
              min={0}
              max={key === "comision" ? 100 : undefined}
              step={key === "reservas" ? 1 : "any"}
              required
              value={values[key]}
              onChange={(e) => setValues({ ...values, [key]: e.target.value })}
              className="mt-2 w-full rounded-xl border border-black/20 px-4 py-2 text-base text-[#222] focus:outline-[#0095B3]"
            />
          </label>
        ))}
        <fieldset>
          <legend className="mb-2 text-sm text-[#484848]">Plan de Nos Quedamos</legend>
          <div className="flex flex-wrap gap-2">
            {(["base", "pro"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={plan === key}
                onClick={() => setPlan(key)}
                className={
                  "rounded-full px-4 py-1.5 text-sm font-semibold " +
                  (plan === key ? "bg-[#222] text-white" : "bg-[#F7F7F7] text-[#222]")
                }
              >
                {plans[key].name} · {ars(plans[key].price)}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div
        aria-live="polite"
        className="min-w-0 rounded-2xl bg-[#F7F7F7] p-6 text-[#484848] [overflow-wrap:anywhere]"
      >
        {missing ? (
          <p>
            Completá los importes y la comisión para comparar. Si un cargo no corresponde,
            ingresá 0.
          </p>
        ) : invalid ||
          !Number.isSafeInteger(Math.round(total * 1200)) ||
          !Number.isFinite(revenue) ? (
          <p>
            Revisá los valores. Usá montos positivos o cero, reservas enteras y una comisión
            entre 0 y 100%.
          </p>
        ) : (
          <>
            <dl className="space-y-3">
              {(
                [
                  ["Facturación mensual", revenue],
                  ["Comisiones del otro proveedor", fees],
                  ["Otro proveedor por mes", total],
                  ["Nos Quedamos " + selected.name + " por mes", selected.price],
                  ["Otro proveedor por año", total * 12],
                  ["Nos Quedamos por año", selected.price * 12],
                ] as const
              ).map(([label, value]) => (
                <div
                  key={label}
                  className="flex flex-wrap justify-between gap-2 border-b border-black/5 pb-3"
                >
                  <dt>{label}</dt>
                  <dd className="font-semibold text-[#222]">{ars(value)}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-xl font-bold text-[#222]">
              {diff === 0 ? (
                "Ambas opciones cuestan lo mismo."
              ) : (
                <>
                  {cheaper} cuesta {ars(Math.abs(diff))} menos por mes.
                </>
              )}
            </p>
            <p className="mt-2">Diferencia anual estimada de {ars(Math.abs(diff) * 12)}.</p>
          </>
        )}
        <p className="mt-4 text-xs text-[#717171]">
          Proyección de 12 meses iguales, sin descuentos anuales, impuestos ni costos de
          procesamiento de pagos.
        </p>
      </div>
    </div>
  )
}
