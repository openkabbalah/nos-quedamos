"use client"
import { useEffect, useState } from "react"
import { cancelWatch } from "@/app/(public)/[slug]/watch"
export function Cancel() {
  const [status, set] = useState("Procesando la baja…")
  useEffect(() => {
    cancelWatch(location.hash.slice(1))
      .then((ok) => set(ok ? "Este aviso ya no está activo." : "Revisá el enlace de baja."))
      .catch(() => set("No pudimos procesar la baja. Recargá para volver a intentar."))
  }, [])
  return <p role="status">{status}</p>
}
