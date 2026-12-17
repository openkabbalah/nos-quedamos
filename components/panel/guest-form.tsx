import { useState } from "react"
import { createGuest, editGuest } from "@/app/(panel)/panel/actions"
import type { Guest } from "@/lib/reports"
import { Button } from "@/components/ui/button"

export function GuestForm({
  p,
  contact,
  saved,
  open,
}: {
  p: string
  contact?: Guest
  saved: () => void
  open: (id: string) => void
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [duplicate, setDuplicate] = useState("")
  return (
    <form
      className="space-y-4 text-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        const data = Object.fromEntries(new FormData(e.currentTarget))
        setBusy(true)
        setMessage("")
        setDuplicate("")
        try {
          const result = contact
            ? await editGuest(p, contact.guest, data)
            : await createGuest(p, data)
          if (result.error) setMessage(result.error)
          else if (result.duplicates.length) setDuplicate(result.duplicates[0].guest)
          else {
            setMessage("Ficha guardada.")
            saved()
          }
        } catch {
          setMessage("Revisá la conexión y volvé a intentar.")
        } finally {
          setBusy(false)
        }
      }}
    >
      <fieldset disabled={busy} className="grid gap-4">
        <label>
          Nombre y apellido
          <input name="name" required maxLength={100} defaultValue={contact?.name} />
        </label>
        <div className="pair">
          <label>
            WhatsApp
            <input
              name="phone"
              type="tel"
              maxLength={40}
              placeholder="351 555 1234"
              defaultValue={contact?.phone ?? ""}
            />
          </label>
          <label>
            DNI
            <input
              name="dni"
              inputMode="numeric"
              maxLength={20}
              defaultValue={contact?.dni ?? ""}
            />
          </label>
        </div>
        <label>
          Email
          <input
            name="email"
            type="email"
            maxLength={254}
            defaultValue={contact?.email ?? ""}
          />
        </label>
        <label>
          Notas
          <textarea
            name="notes"
            rows={2}
            maxLength={2000}
            defaultValue={contact?.notes ?? ""}
          />
        </label>
        <label>
          Preferencias
          <textarea
            name="preferences"
            rows={2}
            maxLength={2000}
            defaultValue={contact?.preferences ?? ""}
          />
        </label>
        {duplicate && (
          <div role="alert" className="rounded-xl bg-secondary p-3">
            Ya existe un cliente con ese email, WhatsApp o DNI.{" "}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => open(duplicate)}
            >
              Abrir cliente existente
            </button>
          </div>
        )}
        {message && <p role="status">{message}</p>}
        <Button>{busy ? "Guardando…" : contact ? "Guardar ficha" : "Crear cliente"}</Button>
      </fieldset>
    </form>
  )
}
