import { useEffect, useState } from "react"
import { watchCounts } from "@/app/(panel)/panel/actions"
import type { WatchCount } from "@/lib/availability-watch"
import { shortDate } from "@/lib/booking"

export function WatchCounts({ property, epoch }: { property: string; epoch: number }) {
  const [page, setPage] = useState(1)
  const [rows, set] = useState<WatchCount[]>([])
  const [failed, fail] = useState(false)
  useEffect(() => {
    let active = true
    watchCounts(property, page)
      .then((data) => {
        if (active) {
          set(data)
          fail(false)
        }
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [property, epoch, page])
  if (!rows.length && page === 1 && !failed) return null
  return (
    <section
      className="mb-4 rounded-2xl border bg-card p-4"
      aria-label="Avisos de disponibilidad"
    >
      <h2 className="font-bold">Personas esperando disponibilidad</h2>
      {failed ? (
        <p>No pudimos consultar los avisos.</p>
      ) : (
        <ul>
          {rows.slice(0, 10).map((row) => (
            <li
              className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"
              key={row.check_in + row.check_out}
            >
              <span>
                {shortDate(row.check_in)} al {shortDate(row.check_out)}
              </span>
              <strong>
                {row.waiting} {row.waiting === 1 ? "persona" : "personas"}
              </strong>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-muted-foreground">
        Una por correo y estadía. Los avisos no bloquean fechas.
      </p>
      <div className="flex gap-4">
        {page > 1 && (
          <button className="p-2 underline" onClick={() => setPage(page - 1)}>
            Anterior
          </button>
        )}
        {rows.length > 10 && (
          <button className="p-2 underline" onClick={() => setPage(page + 1)}>
            Siguiente
          </button>
        )}
      </div>
    </section>
  )
}
