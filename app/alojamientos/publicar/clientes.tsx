"use client"

import Image from "next/image"
import { useRef } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"

export type Cliente = { slug: string; name: string; photo: string; place: string }

const flecha =
  "hidden size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-neutral-300 bg-white sm:flex"

// Una sola fila: se desliza con el dedo o con las flechas.
export function Clientes({ items }: { items: Cliente[] }) {
  const fila = useRef<HTMLUListElement>(null)
  const mover = (sentido: number) =>
    fila.current?.scrollBy({
      left: sentido * fila.current.clientWidth * 0.8,
      behavior: "smooth",
    })
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Ver anteriores"
        className={flecha}
        onClick={() => mover(-1)}
      >
        <ChevronLeft size={20} />
      </button>
      <ul
        ref={fila}
        className="flex min-w-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto pb-2 text-left"
      >
        {items.map((c) => (
          <li key={c.slug} className="w-44 shrink-0 snap-start md:w-52">
            <a
              href={"/" + c.slug}
              className="block h-full overflow-hidden rounded-2xl border border-neutral-200 bg-white"
            >
              <div className="relative aspect-[1.4] bg-neutral-100">
                <Image
                  unoptimized
                  fill
                  sizes="208px"
                  alt={c.name}
                  src={c.photo}
                  className="object-cover"
                />
              </div>
              <div className="p-3">
                <b className="line-clamp-2 text-sm leading-snug">{c.name}</b>
                <span className="text-xs text-neutral-600">{c.place}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
      <button
        type="button"
        aria-label="Ver siguientes"
        className={flecha}
        onClick={() => mover(1)}
      >
        <ChevronRight size={20} />
      </button>
    </div>
  )
}
