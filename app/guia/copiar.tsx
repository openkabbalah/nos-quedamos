"use client"

import { useRef, useState } from "react"
import { Check, Copy } from "lucide-react"

export function CopiarMensaje({ mensaje }: { mensaje: string }) {
  const texto = useRef<HTMLParagraphElement>(null)
  const [estado, avisar] = useState("")
  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje)
      avisar("¡Copiado!")
    } catch {
      const seleccion = window.getSelection()
      if (texto.current && seleccion) {
        seleccion.selectAllChildren(texto.current)
        avisar("Seleccionamos el mensaje. Usá la opción Copiar de tu dispositivo.")
      } else avisar("Seleccioná el mensaje y copialo manualmente.")
    }
  }

  return (
    <div className="mt-5 rounded-2xl bg-[#0B2A33] p-5 text-left text-white">
      <p ref={texto} className="select-all text-base leading-relaxed">
        {mensaje}
      </p>
      <button
        type="button"
        onClick={copiar}
        className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-bold text-[#0B2A33]"
      >
        {estado === "¡Copiado!" ? <Check size={17} /> : <Copy size={17} />} Copiar mensaje
      </button>
      <p role="status" className="text-sm font-medium text-[#22D3EE] not-empty:mt-3">
        {estado}
      </p>
    </div>
  )
}
