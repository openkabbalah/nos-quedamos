import { useEffect, useState } from "react"
import { quoteManual } from "@/app/(panel)/panel/actions"
import { money } from "@/lib/panel"

export type ManualStay = {
  type: string
  start: string
  end: string
  adults: number
  children: number
  babies: number
  pets: number
}

type Quote = { nights: number; total: string; deposit: string }

// Lo mismo que va a guardar la reserva, visible antes de confirmarla.
export function ManualQuote({ property, stay }: { property: string; stay: ManualStay }) {
  const key = JSON.stringify(stay)
  const [result, set] = useState<{ key: string; quote: Quote | null }>()
  useEffect(() => {
    let current = true
    quoteManual(property, JSON.parse(key) as ManualStay)
      .catch(() => null)
      .then((quote) => current && set({ key, quote }))
    return () => {
      current = false
    }
  }, [property, key])
  const quote = result?.key === key ? result.quote : undefined
  return (
    <div role="status" className="rounded-xl bg-secondary p-3 text-sm">
      {quote === undefined ? (
        "Calculando…"
      ) : !quote ? (
        "No hay precio para esos datos. Revisá disponibilidad, estadía mínima y capacidad."
      ) : (
        <>
          <p>
            {quote.nights} {quote.nights === 1 ? "noche" : "noches"} · Total{" "}
            <strong>{money(quote.total)}</strong>
          </p>
          <p>
            Seña sugerida <strong>{money(quote.deposit)}</strong>
          </p>
        </>
      )}
    </div>
  )
}
