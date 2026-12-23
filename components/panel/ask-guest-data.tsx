"use client"
import { useState } from "react"
import { setAskGuestData } from "@/app/(panel)/panel/actions"

export function AskGuestData({ p, initial }: { p: string; initial: boolean }) {
  const [on, set] = useState(initial)
  const [message, notify] = useState("")
  const [busy, lock] = useState(false)
  return (
    <div className="rounded-xl border p-4 text-sm">
      <label className="flex items-center justify-between gap-4">
        <span>
          <strong className="block">Solicitar datos adicionales</strong>
          Documento y domicilio del huésped, al reservar
        </span>
        <input
          type="checkbox"
          role="switch"
          className="size-5 shrink-0"
          checked={on}
          disabled={busy}
          onChange={async (e) => {
            const value = e.target.checked
            set(value)
            lock(true)
            notify("")
            try {
              const error = await setAskGuestData(p, value)
              if (error) set(!value)
              notify(error || (value ? "Activado." : "Desactivado."))
            } catch {
              set(!value)
              notify("No pudimos guardar. Revisá la conexión.")
            } finally {
              lock(false)
            }
          }}
        />
      </label>
      {message && <p role="status">{message}</p>}
    </div>
  )
}
