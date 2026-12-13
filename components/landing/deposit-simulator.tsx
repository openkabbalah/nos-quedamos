"use client"
import { useState } from "react"

const ars = (n: number) => "$ " + Math.round(n).toLocaleString("es-AR")
const porcentajes = [10, 20, 30, 40, 50, 100]

function NumberField({
  label,
  value,
  onChange,
  suffix,
  placeholder,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  suffix?: string
  placeholder?: string
}) {
  return (
    <label className="block text-sm text-[#484848]">
      {label}
      <span className="mt-1.5 flex items-center rounded-xl bg-white ring-1 ring-black/15 focus-within:ring-2 focus-within:ring-[#0095B3]">
        <input
          inputMode="decimal"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          className="w-full rounded-xl bg-transparent px-4 py-3 text-lg font-semibold text-[#222] outline-none"
        />
        {suffix && <span className="pr-4 text-[#717171]">{suffix}</span>}
      </span>
    </label>
  )
}

const num = (v: string) => Number(v.replace(/\./g, "").replace(",", "."))

// Simulador de seña: total, seña, saldo y (opcional) neto después del costo de cobro.
export function DepositSimulator({ cta }: { cta: string }) {
  const [noche, setNoche] = useState("120000")
  const [noches, setNoches] = useState("4")
  const [pct, setPct] = useState(30)
  const [tarifa, setTarifa] = useState("")

  const precio = num(noche)
  const cantidad = Math.floor(num(noches))
  const valido = precio > 0 && cantidad > 0
  const total = valido ? precio * cantidad : 0
  const sena = total * (pct / 100)
  const t = tarifa.trim() === "" ? null : num(tarifa)
  const tarifaOk = t !== null && t >= 0 && t <= 100
  const costo = tarifaOk ? sena * (t / 100) : null

  return (
    <div className="grid gap-8 rounded-3xl bg-white p-6 ring-1 ring-black/10 sm:p-8 lg:grid-cols-2">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <NumberField label="Precio por noche" value={noche} onChange={setNoche} suffix="$" />
          <NumberField label="Noches" value={noches} onChange={setNoches} />
        </div>
        <div>
          <p className="text-sm text-[#484848]">Porcentaje de seña</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {porcentajes.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={pct === p}
                onClick={() => setPct(p)}
                className={
                  "rounded-full px-4 py-2 font-semibold " +
                  (pct === p ? "bg-[#222] text-white" : "bg-[#F7F7F7] text-[#222]")
                }
              >
                {p}%
              </button>
            ))}
          </div>
        </div>
        <NumberField
          label="Costo de cobro de tu cuenta de Mercado Pago (opcional)"
          value={tarifa}
          onChange={setTarifa}
          suffix="%"
          placeholder="Lo ves en tu cuenta"
        />
        {!valido && (
          <p className="text-sm text-[#B3261E]">
            Ingresá un precio por noche y una cantidad de noches mayores a cero.
          </p>
        )}
        {tarifa.trim() !== "" && !tarifaOk && (
          <p className="text-sm text-[#B3261E]">El costo de cobro va entre 0% y 100%.</p>
        )}
      </div>

      <div className="rounded-2xl bg-[#F7F7F7] p-6" aria-live="polite">
        <dl className="space-y-3 text-[#484848]">
          <div className="flex justify-between gap-4 border-b border-black/5 pb-3">
            <dt>Precio total de la estadía</dt>
            <dd className="font-semibold text-[#222]">{ars(total)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-black/5 pb-3">
            <dt>Saldo pendiente</dt>
            <dd className="font-semibold text-[#222]">{ars(total - sena)}</dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-black/5 pb-3">
            <dt>Costo de cobro</dt>
            <dd className="font-semibold text-[#222]">
              {costo === null ? "Ingresá tu tarifa" : "− " + ars(costo)}
            </dd>
          </div>
        </dl>
        <p className="mt-6 text-sm text-[#484848]">Seña que paga el huésped</p>
        <p className="text-4xl font-bold text-[#0095B3]" style={{ letterSpacing: "-0.03em" }}>
          {ars(sena)}
        </p>
        {costo !== null && (
          <p className="mt-1 text-[#484848]">Te quedan {ars(sena - costo)} de esa seña.</p>
        )}
        <a
          href={cta}
          className="mt-6 inline-flex rounded-full bg-primary px-6 py-3 font-semibold text-[#05333D]"
        >
          Quiero cobrar señas automáticamente
        </a>
        <p className="mt-4 text-xs text-[#717171]">
          Simulación orientativa. No contempla impuestos, retenciones ni cargos adicionales.
        </p>
      </div>
    </div>
  )
}
