"use client"
import { useState } from "react"
import { watch } from "@/app/(public)/[slug]/watch"
import { shortDate, type StayRequest } from "@/lib/booking"
import { Button } from "@/components/ui/button"

export function WatchForm({ stay }: { stay: StayRequest }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [url, setUrl] = useState("")
  if (url)
    return (
      <div className="mt-4 grid gap-2 rounded-xl bg-secondary p-4 text-sm">
        <strong role="status">Activaste el aviso por email.</strong>
        <p>
          Te escribimos una sola vez si aparece lugar antes de tu llegada. Esto no reserva la
          unidad.
        </p>
        <a href={url} className="font-medium underline">
          Dar de baja el aviso
        </a>
        <label>
          Guardá el enlace para darte de baja más tarde
          <input
            readOnly
            value={url}
            onFocus={(e) => e.target.select()}
            className="mt-1 w-full rounded-lg border bg-background p-2"
          />
        </label>
      </div>
    )
  const input = "mt-1 block w-full rounded-xl border bg-background p-2 text-base"
  return (
    <form
      className="mt-4 grid gap-3 rounded-xl bg-secondary p-4 text-sm"
      onSubmit={async (e) => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        setBusy(true)
        setError("")
        try {
          const response = await watch(stay, data)
          if (response.token)
            setUrl(location.origin + "/espera/baja/disponibilidad#" + response.token)
          else setError(response.error ?? "No pudimos activar el aviso.")
        } catch {
          setError("No pudimos guardar el aviso. Volvé a intentar.")
        } finally {
          setBusy(false)
        }
      }}
    >
      <h3 className="text-lg font-semibold">Avisame si se libera</h3>
      <p>
        {shortDate(stay.checkIn)} al {shortDate(stay.checkOut)} · El aviso vence el día de
        llegada y no bloquea fechas.
      </p>
      <input type="hidden" name="website" autoComplete="off" />
      <label>
        Nombre
        <input
          className={input}
          autoComplete="given-name"
          name="name"
          required
          maxLength={100}
        />
      </label>
      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          className={input}
          name="email"
          maxLength={254}
          required
        />
      </label>
      <label>
        <input name="consent" value="yes" type="checkbox" required /> Acepto recibir un solo
        email si hay lugar para esta búsqueda.
      </label>
      {error && <p role="alert">{error}</p>}
      <Button disabled={busy} type="submit">
        {busy ? "Guardando…" : "Activar aviso"}
      </Button>
    </form>
  )
}
