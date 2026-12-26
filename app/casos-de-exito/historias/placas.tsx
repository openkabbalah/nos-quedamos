"use client"

import { useEffect, useState } from "react"
import { casos, rutaCaso, type Caso } from "@/content/casos/lista"

// Placa vertical 1080×1920. Se dibuja en el navegador para guardarla desde el celular.
function dibujar(c: Caso, foto: HTMLImageElement) {
  const lienzo = document.createElement("canvas")
  lienzo.width = 1080
  lienzo.height = 1920
  const x = lienzo.getContext("2d")!
  x.fillStyle = "#0B2A33"
  x.fillRect(0, 0, 1080, 1920)
  // La foto cubre el cuadrado de arriba sin deformarse.
  const entero = Math.min(foto.naturalWidth, foto.naturalHeight)
  const lado = entero * (c.recorte?.lado ?? 1)
  x.drawImage(
    foto,
    c.recorte ? foto.naturalWidth - lado : (foto.naturalWidth - lado) / 2,
    c.recorte ? foto.naturalHeight * c.recorte.arriba : (foto.naturalHeight - lado) / 2,
    lado,
    lado,
    0,
    0,
    1080,
    1080,
  )
  x.textAlign = "center"
  const texto = (t: string, y: number, tam: number, color: string, peso = 500) => {
    x.fillStyle = color
    x.font = `${peso} ${tam}px "Outfit Variable", system-ui, sans-serif`
    x.fillText(t, 540, y, 960)
  }
  texto("SE SUMÓ A NOS QUEDAMOS", 1190, 34, "#22D3EE", 700)
  texto(c.nombre, 1310, 88, "#fff", 800)
  texto(c.lugar, 1380, 40, "#C3D5DA")
  texto("Conocé su historia ↓", 1500, 46, "#fff", 600)
  // Entre 1540 y 1760 queda libre para el sticker de enlace.
  texto("nosquedamos.com.ar", 1830, 32, "#8FA9B1")
  return lienzo.toDataURL("image/jpeg", 0.92)
}

function Placa({ c }: { c: Caso }) {
  const [url, setUrl] = useState<string | null>(null)
  const enlace = "https://nosquedamos.com.ar" + rutaCaso(c.clave)
  useEffect(() => {
    const foto = new window.Image()
    foto.crossOrigin = "anonymous"
    foto.onload = () => {
      void document.fonts
        .load('800 88px "Outfit Variable"')
        .then(() => setUrl(dibujar(c, foto)))
    }
    foto.src = c.portada
  }, [c])
  return (
    <li className="flex flex-col gap-3">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador
        <img src={url} alt={"Historia de " + c.nombre} className="w-full rounded-2xl" />
      ) : (
        <p className="text-sm">Armando la placa…</p>
      )}
      <button
        type="button"
        onClick={() => void navigator.clipboard?.writeText(enlace)}
        className="rounded-full border border-black/15 px-4 py-3 text-sm font-semibold"
      >
        Copiar enlace
      </button>
      <p className="text-xs break-all text-[#5B7078]">{enlace}</p>
    </li>
  )
}

export function Placas() {
  return (
    <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {casos.map((c) => (
        <Placa key={c.clave} c={c} />
      ))}
    </ul>
  )
}
