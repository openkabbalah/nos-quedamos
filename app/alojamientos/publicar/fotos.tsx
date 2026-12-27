"use client"
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react"

// La proporción de cada miniatura es la de la foto, así no se recorta a nadie.
const fotos = [
  ["meli", "Fernando en Mercado Libre Experience", "aspect-[3/4]"],
  ["kimochi", "Fernando junto a un stand de Kimochi", "aspect-[3/4]"],
  ["mar", "Fernando frente al mar al atardecer", "aspect-[4/3]"],
  ["andes", "Fernando frente a una montaña nevada", "aspect-[3/4]"],
  ["auto", "Fernando en su auto", "aspect-[3/4]"],
  ["ciudad", "Fernando con una ciudad de fondo", "aspect-[4/3]"],
  ["mesa", "Fernando aplaudiendo en un evento", "aspect-[3/2]"],
  ["selfie", "Fernando con otra persona en un evento", "aspect-[4/3]"],
] as const

const flecha = "h-11 w-11 cursor-pointer rounded-full border border-neutral-300 text-lg"

export function Fotos() {
  const tira = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState<(typeof fotos)[number]>()
  const mover = (sentido: number) =>
    tira.current?.scrollBy({
      left: sentido * tira.current.clientWidth * 0.8,
      behavior: "smooth",
    })
  return (
    <div className="space-y-2">
      <div
        ref={tira}
        className="flex snap-x gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {fotos.map((foto) => (
          <button
            type="button"
            key={foto[0]}
            className={"h-32 shrink-0 cursor-pointer snap-start md:h-36 " + foto[2]}
            aria-label={"Ampliar foto: " + foto[1]}
            onClick={() => {
              setOpen(foto)
              dialog.current?.showModal()
            }}
          >
            <img
              src={`/equipo/${foto[0]}.jpg`}
              alt={foto[1]}
              loading="lazy"
              className="h-full w-full rounded-lg object-cover"
            />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-neutral-600">Tocá una foto para verla grande.</p>
        <div className="flex gap-2">
          <button
            type="button"
            className={flecha}
            aria-label="Fotos anteriores"
            onClick={() => mover(-1)}
          >
            ←
          </button>
          <button
            type="button"
            className={flecha}
            aria-label="Fotos siguientes"
            onClick={() => mover(1)}
          >
            →
          </button>
        </div>
      </div>
      <dialog
        ref={dialog}
        onClick={() => dialog.current?.close()}
        className="m-auto max-h-[94dvh] max-w-[94vw] bg-transparent backdrop:bg-black/90"
      >
        {open && (
          <button type="button" className="block cursor-pointer">
            <img
              src={`/equipo/${open[0]}.jpg`}
              alt={open[1]}
              className="max-h-[86dvh] max-w-[94vw] object-contain"
            />
            <span className="mt-2 block text-center text-white">Tocá para cerrar</span>
          </button>
        )}
      </dialog>
    </div>
  )
}
