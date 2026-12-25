"use client"

import Image from "next/image"
import { useState } from "react"
import { Logo } from "@/components/logo"
import { MarketingExitLink } from "@/components/landing/site"

export function Simulador({ nombre, whatsapp }: { nombre: string; whatsapp: string }) {
  const [paso, setPaso] = useState(0)
  const quiero =
    whatsapp +
    "?text=" +
    encodeURIComponent(
      "Hola, quiero probar Nos Quedamos 15 días gratis. Mi alojamiento es: " + nombre,
    )
  const boton = "block w-full rounded-full bg-[#22D3EE] py-4 text-center font-semibold"
  return (
    <main className="min-h-dvh bg-[#F5F8F9] text-[#0B2A33]">
      <p className="bg-[#0B2A33] px-4 py-2 text-center text-sm text-white">
        Página de prueba: no se reserva ni se cobra nada.
      </p>
      <div className="mx-auto max-w-md px-4 py-6">
        <div className="overflow-hidden rounded-3xl bg-white shadow-xl">
          <h1 className="bg-[#2f6f80] px-5 py-5 text-2xl font-semibold break-words text-white">
            {nombre || "Tu alojamiento"}
          </h1>
          <Image
            priority
            src="/alma-calma/p153.jpg"
            alt="Foto de ejemplo"
            width={700}
            height={420}
            className="h-52 w-full object-cover"
          />
          <div className="space-y-4 p-5">
            {paso < 2 ? (
              <>
                <h2 className="text-lg font-semibold">Fin de semana · 2 personas</h2>
                <dl className="space-y-2">
                  {[
                    ["Estadía", "Viernes a domingo, 2 noches"],
                    ["Total", "$ 180.000"],
                    ["Seña 30%", "$ 54.000"],
                  ].map(([dato, valor]) => (
                    <div
                      key={dato}
                      className="flex justify-between gap-3 rounded-xl bg-[#F5F8F9] px-4 py-3"
                    >
                      <dt>{dato}</dt>
                      <dd className="text-right font-semibold">{valor}</dd>
                    </div>
                  ))}
                </dl>
                <button type="button" className={boton} onClick={() => setPaso(paso + 1)}>
                  {paso === 0 ? "Reservar" : "Simular el pago de la seña"}
                </button>
              </>
            ) : (
              <div role="status" className="space-y-4 text-center">
                <h2 className="text-xl font-semibold">¡Reserva confirmada!</h2>
                <p>Así de simple lo hace tu huésped. Y a vos te llega este aviso:</p>
                <p className="rounded-2xl bg-[#E6FBFE] p-4 font-semibold">
                  🔔 Nueva reserva · seña $ 54.000
                </p>
                <a data-meta-lead="Prueba - Simulación" href={quiero} className={boton}>
                  Quiero el mío, 15 días gratis
                </a>
              </div>
            )}
          </div>
        </div>
        <MarketingExitLink
          href="/"
          className="mt-6 flex items-center justify-center gap-2 text-sm text-[#47606A]"
        >
          <Logo size={22} /> Hecho con Nos Quedamos
        </MarketingExitLink>
      </div>
    </main>
  )
}
