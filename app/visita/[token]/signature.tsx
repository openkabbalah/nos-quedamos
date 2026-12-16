"use client"
import { useRef } from "react"
export function Signature() {
  const field = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  return (
    <div>
      <p className="mb-2 font-semibold">Firmá acá</p>
      <input type="hidden" name="signature" ref={field} />
      <canvas
        width={500}
        height={180}
        ref={canvas}
        tabIndex={-1}
        aria-label="Firma del huésped"
        className="w-full touch-none rounded-2xl border border-dashed border-stone-500 bg-stone-50"
        onPointerDown={(e) => {
          const c = e.currentTarget
          c.setPointerCapture(e.pointerId)
          const ctx = c.getContext("2d")!
          ctx.lineWidth = 2.3
          ctx.lineCap = "round"
          ctx.beginPath()
          ctx.moveTo(
            (e.nativeEvent.offsetX * 500) / c.clientWidth,
            (e.nativeEvent.offsetY * 180) / c.clientHeight,
          )
        }}
        onPointerMove={(e) => {
          const c = e.currentTarget
          if (!c.hasPointerCapture(e.pointerId)) return
          const ctx = c.getContext("2d")!
          ctx.lineTo(
            (e.nativeEvent.offsetX * 500) / c.clientWidth,
            (e.nativeEvent.offsetY * 180) / c.clientHeight,
          )
          ctx.stroke()
          field.current!.value = c.toDataURL()
        }}
      />
      <button
        type="button"
        className="min-h-11 underline underline-offset-4"
        onClick={() => {
          canvas.current!.getContext("2d")!.clearRect(0, 0, 500, 180)
          field.current!.value = ""
        }}
      >
        Borrar firma
      </button>
    </div>
  )
}
