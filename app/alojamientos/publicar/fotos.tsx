"use client"
/* eslint-disable @next/next/no-img-element */
import { useRef, useState } from "react"

// ancho: columnas que ocupa de 2
const fotos = [
  ["meli", "Fernando en Mercado Libre Experience", "col-span-1 aspect-[3/4]"],
  ["kimochi", "Fernando junto a un stand de Kimochi", "col-span-1 aspect-[3/4]"],
  ["mar", "Fernando frente al mar al atardecer", "col-span-2 aspect-[4/3]"],
  ["andes", "Fernando frente a una montaña nevada", "col-span-1 aspect-[3/4]"],
  ["auto", "Fernando en su auto", "col-span-1 aspect-[3/4]"],
  ["ciudad", "Fernando con una ciudad de fondo", "col-span-2 aspect-[4/3]"],
  ["mesa", "Fernando aplaudiendo en un evento", "col-span-2 aspect-[3/2]"],
  ["selfie", "Fernando con otra persona en un evento", "col-span-2 aspect-[4/3]"],
] as const

export function Fotos() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState<(typeof fotos)[number]>()
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {fotos.map((foto) => (
          <button
            type="button"
            key={foto[0]}
            className={"cursor-pointer overflow-hidden rounded-xl " + foto[2]}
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
              className="h-full w-full object-cover"
            />
          </button>
        ))}
      </div>
      <p className="text-sm text-neutral-600">Tocá una foto para verla grande.</p>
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
    </>
  )
}
