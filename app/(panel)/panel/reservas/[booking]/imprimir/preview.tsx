"use client"
import { useState, useEffect, type ReactNode } from "react"
import Link from "next/link"
import { Printer, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
const paper = {
  A4: "@page { size: A4 portrait; margin: 12mm }",
  A5: "@page { size: A5 portrait; margin: 9mm }",
}
const key = "nq-reserva-papel"
export function Preview({ children, back }: { children: ReactNode; back: string }) {
  const [format, setFormat] = useState<keyof typeof paper>("A4")
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        if (localStorage.getItem(key) === "A5") setFormat("A5")
      } catch {
        /* Almacenamiento deshabilitado. */
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return (
    <main className="print-preview" data-paper={format}>
      <style>{paper[format]}</style>
      <nav
        aria-label="Impresión"
        className="flex flex-wrap items-center justify-center gap-3 bg-white px-3 py-3 text-sm"
      >
        <Link className="flex items-center gap-1 underline" href={back}>
          <ArrowLeft size={16} />
          Volver a la reserva
        </Link>
        <div role="group" aria-label="Tamaño del papel" className="flex gap-1">
          {(["A4", "A5"] as const).map((size) => (
            <Button
              key={size}
              aria-pressed={format === size}
              variant={format === size ? "default" : "outline"}
              onClick={() => {
                setFormat(size)
                try {
                  localStorage.setItem(key, size)
                } catch {
                  /* La elección sigue vigente en esta pestaña. */
                }
              }}
            >
              {size}
            </Button>
          ))}
        </div>
        <Button onClick={() => window.print()}>
          <Printer />
          Imprimir o guardar PDF
        </Button>
      </nav>
      <div className="paper-tray">{children}</div>
    </main>
  )
}
