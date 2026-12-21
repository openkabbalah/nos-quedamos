"use client"
import { useState } from "react"
import { Check } from "lucide-react"
import { plans, ars } from "@/lib/plans"
import { monthlyCommission } from "@/lib/ambassadors"

export function Calculator({ commissionPercent }: { commissionPercent: number }) {
  const [plan, setPlan] = useState<keyof typeof plans>("base")
  const [count, setCount] = useState(1)
  return (
    <div className="mt-8 grid overflow-hidden rounded-[2rem] border border-black/10 shadow-[0_12px_42px_#0b2a330a] md:grid-cols-[1.2fr_1fr]">
      <div className="space-y-8 p-5 sm:p-9">
        <fieldset>
          <legend className="mb-3 font-semibold">Plan del alojamiento</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["base", "pro"] as const).map((key) => (
              <label
                key={key}
                className="relative cursor-pointer rounded-2xl border border-black/20 p-3 has-checked:border-[var(--nq-night)] has-checked:bg-cyan-50 has-checked:ring-1 has-checked:ring-[var(--nq-night)] has-focus-visible:outline-2 has-focus-visible:outline-offset-4 sm:p-5 motion-safe:transition-colors"
              >
                <input
                  className="sr-only"
                  type="radio"
                  name="plan"
                  value={key}
                  checked={plan === key}
                  onChange={() => setPlan(key)}
                />
                <span className="flex items-center justify-between text-lg font-bold">
                  {plans[key].name}
                  {key === plan && <Check size={20} aria-hidden />}
                </span>
                <span className="mt-1 block text-sm">{ars(plans[key].price)} / mes</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label
            htmlFor="activos"
            className="flex items-center justify-between gap-2 font-semibold"
          >
            Alojamientos activos
            <span aria-hidden className="rounded-xl bg-cyan-50 px-4 py-2 text-lg tabular-nums">
              {count}
            </span>
          </label>
          <input
            id="activos"
            type="range"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(e.target.valueAsNumber)}
            className="mt-2 h-10 w-full cursor-pointer accent-[var(--nq-night)] focus-visible:outline-2"
          />
          <div aria-hidden className="flex justify-between text-sm text-neutral-600">
            <span>1</span>
            <span>100</span>
          </div>
        </div>
      </div>
      <div className="flex flex-col justify-center bg-[var(--nq-night)] p-6 text-white sm:p-10">
        <p className="font-medium">Comisión mensual estimada</p>
        <output
          htmlFor="activos"
          aria-live="polite"
          className="mt-3 block text-4xl font-bold tracking-tight text-primary tabular-nums sm:text-5xl"
        >
          {ars(monthlyCommission(plan, count, commissionPercent))}
        </output>
        <p className="mt-5 text-sm text-cyan-50">
          {ars(monthlyCommission(plan, 1, commissionPercent))} por alojamiento × {count}
        </p>
        <p className="mt-6 border-t border-white/20 pt-5 text-sm text-cyan-50">
          {commissionPercent}% del abono mensual del plan {plans[plan].name}, sin descuentos.
        </p>
      </div>
    </div>
  )
}
