"use client"
import { useEffect, useRef } from "react"

// Video corto en loop, sin sonido: se comporta como un GIF pero pesa mucho menos.
// Solo se reproduce cuando está a la vista.
export function LoopVideo({
  src,
  poster,
  label,
}: {
  src: string
  poster: string
  label: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return v.pause()
        // Algunos navegadores descargan el MP4 completo incluso con preload="metadata".
        if (v.getAttribute("src") !== src) v.src = src
        void v.play().catch(() => {})
      },
      { threshold: 0.25 },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [src])
  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
      className="block h-auto w-full"
    />
  )
}
