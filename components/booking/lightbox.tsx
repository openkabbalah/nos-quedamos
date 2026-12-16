"use client"

import { useLayoutEffect, useRef, useState } from "react"
import Image from "next/image"
import { ChevronLeft, ChevronRight, X } from "lucide-react"

const control =
  "absolute z-10 grid size-12 place-items-center rounded-full border border-white/40 bg-black/65 text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-white sm:size-14"

export function Lightbox({
  photos,
  index,
  onClose,
}: {
  photos: string[]
  index: number
  onClose: () => void
}) {
  const [current, setCurrent] = useState(index)
  const modal = useRef<HTMLDialogElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const count = photos.length
  function move(delta: number) {
    setCurrent((i) => (i + delta + count) % count)
  }
  useLayoutEffect(() => {
    const dialog = modal.current
    if (!dialog) return
    const previous = document.body.style.overflow
    dialog.showModal()
    document.body.style.overflow = "hidden"
    return () => {
      dialog.close()
      document.body.style.overflow = previous
    }
  }, [])
  if (!count) return null
  return (
    <dialog
      ref={modal}
      aria-label="Fotos del alojamiento"
      aria-modal="true"
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none touch-pan-y touch-pinch-zoom bg-black/[0.92] p-0 text-white backdrop:bg-transparent open:grid open:place-items-center"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault()
          onClose()
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault()
          move(e.key === "ArrowLeft" ? -1 : 1)
        }
        if (e.key === "Tab") {
          const buttons = e.currentTarget.querySelectorAll("button")
          const first = buttons[0],
            last = buttons[buttons.length - 1]
          if (document.activeElement === (e.shiftKey ? first : last)) {
            e.preventDefault()
            ;(e.shiftKey ? last : first).focus()
          }
        }
      }}
      onTouchStart={(e) => {
        const t = e.touches[0]
        start.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null
      }}
      onTouchCancel={() => {
        start.current = null
      }}
      onTouchEnd={(e) => {
        if (!start.current) return
        const t = e.changedTouches[0],
          dx = t.clientX - start.current.x,
          dy = t.clientY - start.current.y
        start.current = null
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1)
      }}
    >
      <button
        type="button"
        aria-label="Cerrar fotos"
        className={control + " top-3 right-3"}
        onClick={onClose}
      >
        <X size={28} />
      </button>
      <span
        role="status"
        aria-atomic="true"
        className="absolute top-4 left-4 rounded-full bg-black/70 px-4 py-2 font-medium tabular-nums"
      >
        {current + 1} / {count}
      </span>
      <Image
        key={current}
        unoptimized
        loading="eager"
        draggable={false}
        width={1920}
        height={1280}
        className="h-auto max-h-[88vh] w-auto max-w-[92vw] object-contain"
        src={photos[current]}
        alt={"Foto " + (current + 1) + " de " + count}
      />
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Foto anterior"
            className={control + " left-2 sm:left-6"}
            onClick={() => move(-1)}
          >
            <ChevronLeft size={34} />
          </button>
          <button
            type="button"
            aria-label="Foto siguiente"
            className={control + " right-2 sm:right-6"}
            onClick={() => move(1)}
          >
            <ChevronRight size={34} />
          </button>
        </>
      )}
    </dialog>
  )
}
