"use client"

import { useEffect, useState } from "react"

export type LogoCliente = { nombre: string; logo: string | null; href: string }

// Todos los logos salen en un solo tono, sin fondo y con el mismo tamaño.
const TONO = [74, 96, 104] as const
const ANCHO = 480
const ALTO = 240

function marcaDeAgua(img: HTMLImageElement) {
  const escala = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * escala))
  const h = Math.max(1, Math.round(img.naturalHeight * escala))
  const lienzo = document.createElement("canvas")
  lienzo.width = w
  lienzo.height = h
  const ctx = lienzo.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(img, 0, 0, w, h)
  const datos = ctx.getImageData(0, 0, w, h)
  const p = datos.data
  const luz = (i: number) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]
  // La esquina dice si el fondo es transparente, claro u oscuro.
  const transparente = p[3] < 30
  let suma = 0
  let peso = 0
  for (let i = 0; i < p.length; i += 4) {
    suma += luz(i) * p[i + 3]
    peso += p[i + 3]
  }
  const fondo = transparente ? (peso && suma / peso > 200 ? 0 : 255) : luz(0)
  const fuerza = new Float32Array(w * h)
  let maximo = 0
  for (let i = 0; i < p.length; i += 4) {
    const f = (Math.abs(luz(i) - fondo) * p[i + 3]) / 255
    fuerza[i / 4] = f
    if (f > maximo) maximo = f
  }
  if (maximo < 20) return null
  let x0 = w
  let y0 = h
  let x1 = 0
  let y1 = 0
  for (let i = 0; i < fuerza.length; i++) {
    const a = Math.max(0, Math.min(1, (fuerza[i] / maximo - 0.08) / 0.7))
    p.set([TONO[0], TONO[1], TONO[2], Math.round(a * 255)], i * 4)
    if (a > 0.15) {
      const x = i % w
      const y = Math.floor(i / w)
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  }
  if (x1 <= x0 || y1 <= y0) return null
  ctx.putImageData(datos, 0, 0)
  const salida = document.createElement("canvas")
  salida.width = ANCHO
  salida.height = ALTO
  const rw = x1 - x0 + 1
  const rh = y1 - y0 + 1
  const k = Math.min(ANCHO / rw, ALTO / rh)
  salida
    .getContext("2d")
    ?.drawImage(
      lienzo,
      x0,
      y0,
      rw,
      rh,
      (ANCHO - rw * k) / 2,
      (ALTO - rh * k) / 2,
      rw * k,
      rh * k,
    )
  return salida.toDataURL("image/png")
}

function Marca({ nombre, logo, href, copia }: LogoCliente & { copia?: boolean }) {
  const [listo, setListo] = useState<string | null>(null)
  useEffect(() => {
    if (!logo) return
    let vigente = true
    const img = new window.Image()
    img.crossOrigin = "anonymous"
    img.onload = () => {
      try {
        const resultado = marcaDeAgua(img)
        if (vigente) setListo(resultado)
      } catch {
        // Si el navegador no deja leer la imagen queda el nombre.
      }
    }
    img.src = logo
    return () => {
      vigente = false
    }
  }, [logo])

  return (
    <li className={copia ? "logo copia" : "logo"} aria-hidden={copia || undefined}>
      <a href={href} tabIndex={copia ? -1 : undefined} title={"Ver " + nombre}>
        {listo ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen generada en el navegador
          <img src={listo} alt={nombre} />
        ) : (
          <span>{nombre}</span>
        )}
      </a>
    </li>
  )
}

// Cinta sin fin: dos tandas iguales, y cada una llena el ancho aunque haya pocos logos.
export function Logos({ items }: { items: LogoCliente[] }) {
  const vueltas = Math.max(1, Math.ceil(8 / Math.max(1, items.length)))
  const tanda = (espejo: boolean) => (
    <ul className="tanda" aria-hidden={espejo || undefined}>
      {Array.from({ length: vueltas }, (_, vuelta) =>
        items.map((i) => (
          <Marca key={vuelta + i.nombre} {...i} copia={espejo || vuelta > 0} />
        )),
      )}
    </ul>
  )
  return (
    <div className="carrusel">
      <div className="pista">
        {tanda(false)}
        {tanda(true)}
      </div>
    </div>
  )
}
