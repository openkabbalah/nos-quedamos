"use client"
import { useState } from "react"
import { Button } from "@/components/ui/button"
export function Copy({ url }: { url: string }) {
  const [label, set] = useState("Copiar enlace")
  return (
    <Button
      type="button"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(url)
          set("Copiado")
        } catch {
          set("Seleccioná y copiá el enlace")
        }
      }}
    >
      {label}
    </Button>
  )
}
