"use client"
import { useState } from "react"

const ars = (n: number) => "$ " + Math.round(n).toLocaleString("es-AR")

// Calculadora simple: cuánto se lleva hoy la plataforma y cuánto queda si una parte
// de esas reservas pasa a ser directa.
export function Savings() {
  const [revenue, setRevenue] = useState(3000000)
  const [share, setShare] = useState(40)
  const commission = revenue * 0.15
  const saved = commission * (share / 100)
  return (
    <div className="rounded-3xl bg-white/10 p-6 sm:p-8">
      <label className="block text-sm text-white/80">
        ¿Cuánto facturás por mes en Airbnb o Booking?
        <strong className="mt-1 block text-2xl text-white">{ars(revenue)}</strong>
        <input
          type="range"
          min={500000}
          max={15000000}
          step={250000}
          value={revenue}
          onChange={(e) => setRevenue(Number(e.target.value))}
          className="mt-3 w-full accent-[#22D3EE]"
        />
      </label>
      <label className="mt-6 block text-sm text-white/80">
        Si el {share}% de esos huéspedes reservara directo con vos
        <input
          type="range"
          min={10}
          max={100}
          step={10}
          value={share}
          onChange={(e) => setShare(Number(e.target.value))}
          className="mt-3 w-full accent-[#22D3EE]"
        />
      </label>
      <div className="mt-6 grid gap-4 border-t border-white/15 pt-6 sm:grid-cols-2">
        <div>
          <p className="text-sm text-white/70">Hoy pagás en comisiones</p>
          <p className="text-2xl font-semibold">{ars(commission)}</p>
          <p className="text-sm text-white/70">por mes</p>
        </div>
        <div>
          <p className="text-sm text-white/70">Te quedarías vos</p>
          <p className="text-3xl font-semibold text-[#22D3EE]">{ars(saved)}</p>
          <p className="text-sm text-white/70">por mes · {ars(saved * 12)} al año</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-white/60">
        Cálculo estimado con una comisión del 15%. El plan Pro cuesta $ 79.000 por mes.
      </p>
    </div>
  )
}
