"use client"
import { useActionState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { guardar } from "./actions"
export function Form({
  id,
  op,
  label,
  children,
}: {
  id?: string
  op: string
  label: string
  children?: ReactNode
}) {
  const [error, action, busy] = useActionState(guardar, "")
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id ?? ""} />
      <input type="hidden" name="op" value={op} />
      {children}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button
        className="mt-2"
        variant={op === "bot" || op === "perder" ? "outline" : "default"}
        disabled={busy}
      >
        {busy ? "Guardando…" : label}
      </Button>
    </form>
  )
}
