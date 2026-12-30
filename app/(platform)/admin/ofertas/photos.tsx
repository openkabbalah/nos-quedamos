"use client"
import { useState } from "react"
import { compress } from "@/app/ofertas/compress"

export function Photos({ id, save }: { id: string; save: (form: FormData) => Promise<void> }) {
  const [status, setStatus] = useState("")
  async function send(files: File[]) {
    if (!files.length) return
    if (files.length > 4) return setStatus("Elegí hasta 4 fotos.")
    setStatus("Subiendo…")
    try {
      const form = new FormData()
      form.set("id", id)
      for (const file of files) form.append("photo", await compress(file), "foto.jpg")
      await save(form)
      setStatus("Fotos guardadas.")
    } catch {
      setStatus("No se pudieron guardar las fotos.")
    }
  }
  return (
    <label className="grid gap-1 text-sm font-semibold">
      Cambiar fotos (hasta 4, la primera es la principal)
      <input
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => void send([...(e.target.files ?? [])])}
      />
      <span role="status">{status}</span>
    </label>
  )
}
