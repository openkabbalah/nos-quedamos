"use client"
import { useState, useRef, type ReactNode } from "react"
import { towns } from "@/lib/towns"
import { lodgingTypes } from "@/lib/intake"

export const fieldStyle =
  "mt-1 block w-full min-w-0 rounded-xl border border-neutral-400 bg-white p-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-cyan-700"
const primary =
  "min-h-12 rounded-full bg-[#22D3EE] px-6 py-3 font-bold text-[#05333D] disabled:opacity-60"
const chip =
  "flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-neutral-300 px-3 py-2 text-sm font-semibold has-checked:border-cyan-700 has-checked:bg-cyan-50 has-focus-visible:outline-2"
export function Choices({
  name,
  options = lodgingTypes,
  onChange,
}: {
  name: string
  options?: string[]
  onChange?: (v: string) => void
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {options.map((option) => (
        <label className={chip} key={option}>
          <input
            type="radio"
            name={name}
            required
            value={option}
            onChange={() => onChange?.(option)}
            className="accent-cyan-800"
          />
          {option}
        </label>
      ))}
    </div>
  )
}
export function Place() {
  const [choice, set] = useState("")
  const other = choice === "Otra"
  return (
    <>
      <Choices name="town" options={[...towns, "Otra"]} onChange={set} />
      <div hidden={!other}>
        <label>
          Localidad
          <input
            className={fieldStyle}
            name="locality"
            disabled={!other}
            required
            maxLength={100}
            pattern=".*\S.*"
          />
        </label>
        <label>
          Provincia
          <input
            className={fieldStyle}
            name="province"
            disabled={!other}
            required
            maxLength={100}
            defaultValue="Córdoba"
            pattern=".*\S.*"
          />
        </label>
      </div>
      {!other && (
        <>
          <input type="hidden" name="locality" value={choice} />
          <input type="hidden" name="province" value="Córdoba" />
        </>
      )}
    </>
  )
}
export function Amount({
  name,
  label,
  values,
  max,
  min = 1,
  optional = false,
}: {
  name: string
  label: string
  values: number[]
  max: number
  min?: number
  optional?: boolean
}) {
  const [value, set] = useState("")
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {values.map((n) => (
          <button
            type="button"
            className="min-h-12 min-w-12 rounded-xl border px-3 font-semibold aria-pressed:border-cyan-700 aria-pressed:bg-cyan-50"
            key={n}
            aria-pressed={value === String(n)}
            onClick={() => set(String(n))}
          >
            {name === "price"
              ? "$" + n.toLocaleString("es-AR")
              : name === "deposit"
                ? n + "%"
                : n}
          </button>
        ))}
      </div>
      <label>
        {label}
        <input
          className={fieldStyle}
          type="number"
          inputMode={optional ? "decimal" : "numeric"}
          name={name}
          value={value}
          required={!optional}
          min={min}
          max={max}
          step={optional ? 0.01 : 1}
          onChange={(e) => set(e.target.value)}
        />
      </label>
    </>
  )
}
type Step = [string, ReactNode]
export function Wizard({
  steps,
  finish,
  busy,
  hidden,
  edit,
  onNext,
  onFinish,
}: {
  steps: Step[]
  finish: string
  busy: boolean
  hidden?: boolean
  edit?: boolean
  onNext?: (step: number, data: FormData) => void
  onFinish: (form: HTMLFormElement) => void
}) {
  const [step, set] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  function move(next: number) {
    set(next)
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: "start" })
    })
  }
  return (
    <form
      method="post"
      hidden={hidden}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (busy) return
        const form = e.currentTarget
        if (edit) {
          if (form.reportValidity()) onFinish(form)
          return
        }
        if (!step) return move(1)
        const group = form.querySelectorAll("fieldset")[step - 1]
        for (const input of group.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
          "input,textarea",
        )) {
          if (!input.reportValidity()) return
        }
        if (step === steps.length) return onFinish(form)
        onNext?.(step, new FormData(form))
        move(step + 1)
      }}
    >
      <input name="website" hidden tabIndex={-1} autoComplete="off" />
      {!edit && (
        <>
          <h2
            ref={heading}
            tabIndex={-1}
            className="scroll-mt-24 text-xl font-bold focus:outline-none"
          >
            {step ? steps[step - 1][0] : "8 preguntas breves · unos 2 minutos"}
          </h2>
          {step > 0 && (
            <div className="my-4">
              <p className="text-sm font-semibold text-cyan-900">
                Pregunta {step} de {steps.length}
              </p>
              <progress
                className="mt-2 block h-2 w-full accent-cyan-700"
                aria-label="Progreso"
                value={step}
                max={steps.length}
              />
            </div>
          )}
        </>
      )}
      {steps.map(([title, content], i) => (
        <fieldset
          disabled={busy}
          key={title}
          hidden={!edit && step !== i + 1}
          className="min-w-0"
        >
          <legend className="sr-only">{title}</legend>
          <div className="mb-4 grid min-w-0 gap-4">{content}</div>
        </fieldset>
      ))}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!edit && step > 0 && (
          <button
            type="button"
            className="min-h-12 px-2 font-semibold underline"
            disabled={busy}
            onClick={() => move(step - 1)}
          >
            Atrás
          </button>
        )}
        <button type="submit" disabled={busy} className={primary + " flex-1"}>
          {busy
            ? "Procesando…"
            : edit || step === steps.length
              ? finish
              : step
                ? "Continuar"
                : "Empezar"}
        </button>
      </div>
    </form>
  )
}
