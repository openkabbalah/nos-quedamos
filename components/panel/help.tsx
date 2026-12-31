"use client"
import { useId, useState, type ReactNode } from "react"
import { help } from "@/lib/help"
import "./help.css"

/** Un «?» que se abre al tocarlo. El popover nativo también funciona dentro de diálogos. */
export function Help({ topic }: { topic: string }) {
  const id = useId(),
    [open, setOpen] = useState(false)
  const entry = help[topic]
  if (!entry) return null
  const [title, text, example] = entry
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label="¿Qué es esto?"
        className="help-mark"
      >
        ?
      </button>
      <div
        id={id}
        popover="auto"
        className="help-card"
        onToggle={(e) => setOpen(e.newState === "open")}
      >
        {/* El texto se escribe recién al abrir: cerrado no ocupa nada en la página. */}
        {open && (
          <>
            <strong>{title}</strong>
            <p>{text}</p>
            {example && (
              <p className="help-example">
                <b>Ejemplo:</b> {example}
              </p>
            )}
            <button type="button" popoverTarget={id} popoverTargetAction="hide">
              Entendido
            </button>
          </>
        )}
      </div>
    </>
  )
}

/** El «?» va al lado del campo y fuera de su etiqueta, para no cambiarle el nombre. */
export function WithHelp({
  topic,
  className = "",
  children,
}: {
  topic: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={"relative min-w-0 " + (help[topic] ? "with-help " : "") + className}>
      {children}
      <Help topic={topic} />
    </div>
  )
}
