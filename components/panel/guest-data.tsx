"use client"
import { useState } from "react"
import { Copy } from "lucide-react"
import { saveGuestData } from "@/app/(panel)/panel/actions"
import type { Detail } from "@/lib/panel"
import { Button } from "@/components/ui/button"

// Documento y domicilio de la reserva: listos para copiar al facturar, y editables.
export function GuestData({
  p,
  booking: b,
  readOnly,
}: {
  p: string
  booking: Detail
  readOnly?: boolean
}) {
  const [data, set] = useState({
    country: b.country ?? "",
    document: b.dni ?? b.passport ?? "",
    province: b.province ?? "",
    city: b.city ?? "",
    address: b.address ?? "",
  })
  const [message, notify] = useState("")
  const [busy, lock] = useState(false)
  const names = {
    document: "DNI o pasaporte",
    address: "Calle y número",
    city: "Ciudad",
    province: "Provincia",
    country: "País",
  } as const
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      notify("Copiado.")
    } catch {
      notify("No pudimos copiar. Seleccioná el texto.")
    }
  }
  return (
    <section className="space-y-2">
      <h3>Datos para la factura</h3>
      {(Object.keys(names) as (keyof typeof names)[]).map((key) => (
        <div key={key} className="flex items-end gap-2">
          <label className="min-w-0 flex-1">
            {names[key]}
            <input
              className="block w-full"
              value={data[key]}
              readOnly={readOnly}
              maxLength={key === "address" ? 160 : 60}
              placeholder={key === "country" ? "Argentina" : ""}
              onChange={(e) => set({ ...data, [key]: e.target.value })}
            />
          </label>
          <button
            type="button"
            className="control"
            aria-label={"Copiar " + names[key]}
            disabled={!data[key]}
            onClick={() => void copy(data[key])}
          >
            <Copy size={16} />
          </button>
        </div>
      ))}
      {!readOnly && (
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={async () => {
            lock(true)
            notify("")
            try {
              const error = await saveGuestData(p, b.id, data)
              if (!error) Object.assign(b, saved(data))
              notify(error || "Datos guardados.")
            } catch {
              notify("Revisá la conexión y volvé a intentar.")
            } finally {
              lock(false)
            }
          }}
        >
          Guardar datos
        </Button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  )
}

// La ficha impresa usa lo recién guardado sin volver a consultar la reserva.
function saved(d: Record<"country" | "document" | "province" | "city" | "address", string>) {
  const local = !d.country.trim() || d.country.trim().toLowerCase() === "argentina"
  const document = d.document.replace(/[\s.-]/g, "").toUpperCase() || null
  return {
    country: d.country.trim() || null,
    province: d.province.trim() || null,
    city: d.city.trim() || null,
    address: d.address.trim() || null,
    dni: local ? document : null,
    passport: local ? null : document,
  }
}
