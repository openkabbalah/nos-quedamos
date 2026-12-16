"use client"
import { useRef, useState } from "react"
import { ArrowRight, Check, LoaderCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DrawCheck } from "@/components/booking/feedback"
import { Signature } from "./signature"

const titles = ["Quiénes se alojan", "Tu llegada", "Normas y firma"]
const field = "mt-2 block h-12 w-full min-w-0 rounded-xl border bg-white px-3 text-base"
export function Wizard({
  adults,
  rules,
  send,
}: {
  adults: number
  rules: string
  send: (data: FormData) => Promise<void>
}) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  function move(n: number) {
    setError("")
    setStep(n)
    requestAnimationFrame(() => title.current?.focus())
  }
  return (
    <form
      noValidate
      className="guest-card p-5 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault()
        if (busy) return
        const form = e.currentTarget
        const invalid = form.querySelector<HTMLInputElement>(
          "fieldset:not([hidden]) input:invalid",
        )
        if (invalid) {
          setError(
            step === 0
              ? "Ingresá el DNI de cada adulto con 6 a 10 números, sin puntos."
              : step === 1
                ? "Indicá a qué hora estimás llegar."
                : "Aceptá las normas para completar el check-in.",
          )
          invalid.focus()
          return
        }
        if (step < 2) return move(step + 1)
        const data = new FormData(form)
        if (!data.get("signature")) {
          setError("Falta tu firma. Dibujala dentro del recuadro.")
          form.querySelector("canvas")?.focus()
          return
        }
        setBusy(true)
        try {
          await send(data)
        } catch {
          setError("No pudimos enviar los datos. Revisá tu conexión y volvé a intentar.")
        } finally {
          setBusy(false)
        }
      }}
    >
      <div className="flex items-center gap-4">
        <p className="text-xs font-semibold tracking-widest uppercase">Paso {step + 1} de 3</p>
        <div className="flex flex-1 items-center gap-1" aria-hidden>
          {titles.map((t, i) => (
            <div key={t} className="flex flex-1 items-center gap-1">
              {i < step && <DrawCheck size={18} className="shrink-0 text-primary" />}
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
                <span
                  className={
                    "progress-fill block h-full origin-left bg-primary " +
                    (i <= step ? "scale-x-100" : "scale-x-0")
                  }
                />
              </span>
            </div>
          ))}
        </div>
      </div>
      <h2 ref={title} tabIndex={-1} className="my-5 text-2xl sm:text-3xl">
        {titles[step]}
      </h2>
      <fieldset hidden={step !== 0} className="min-w-0 space-y-5">
        <p className="text-sm text-muted-foreground">
          Ingresá el documento de cada adulto sin puntos ni espacios.
        </p>
        {Array.from({ length: adults }, (_, i) => (
          <label key={i} className="block text-sm font-medium">
            DNI adulto {i + 1}
            <input
              required
              name="dni"
              pattern="[0-9]{6,10}"
              inputMode="numeric"
              className={field}
            />
          </label>
        ))}
      </fieldset>
      <fieldset hidden={step !== 1} className="min-w-0 space-y-5 text-sm font-medium">
        <label className="block">
          Hora de llegada
          <input required type="time" name="time" className={field} />
        </label>
        <label className="block">
          Patente (opcional)
          <input name="plate" className={field} />
        </label>
        <label className="block">
          Alergias (opcional)
          <input name="allergies" className={field} />
        </label>
      </fieldset>
      <fieldset hidden={step !== 2} className="min-w-0 space-y-5 text-sm">
        {rules && <p className="rounded-2xl bg-secondary p-4 whitespace-pre-line">{rules}</p>}
        <label className="flex items-center gap-3">
          <input type="checkbox" required name="rules" className="size-5 accent-primary" />
          Acepto las normas
        </label>
        <Signature />
      </fieldset>
      {error && (
        <p className="mt-4 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="mt-7 flex gap-3">
        {step > 0 && (
          <Button
            variant="outline"
            type="button"
            disabled={busy}
            onClick={() => move(step - 1)}
          >
            Volver
          </Button>
        )}
        <Button
          type="submit"
          disabled={busy}
          aria-busy={busy}
          className="min-h-12 flex-1 rounded-full"
        >
          {busy ? (
            <>
              <LoaderCircle className="motion-safe:animate-spin" />
              Enviando…
            </>
          ) : step === 2 ? (
            <>
              Enviar
              <Check />
            </>
          ) : (
            <>
              Continuar
              <ArrowRight />
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
