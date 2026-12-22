"use client"

import Link from "next/link"
import Image from "next/image"
import { ChevronDown, Check, Clock, MessageCircle } from "lucide-react"
import { useEffect, useState } from "react"
import guias from "@/content/guia-panel.json"
import { checklist, type Setup } from "@/lib/tour"
import type { Property } from "@/lib/panel"
import { contactoWhatsApp } from "@/lib/contacto"
import { loadSetup } from "@/app/(panel)/panel/actions"
import { useSource } from "./source"

const action =
  "inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold text-[#075E6E] underline hover:bg-secondary"

function Hecho({ storageKey }: { storageKey: string }) {
  const [done, setDone] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "1"
    } catch {
      return false
    }
  })
  return (
    <button
      aria-pressed={done}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-semibold aria-pressed:bg-[#E6FBFE]"
      onClick={() => {
        setDone(!done)
        try {
          localStorage.setItem(storageKey, done ? "0" : "1")
        } catch {
          // La marca sigue funcionando mientras esté abierta la ayuda.
        }
      }}
    >
      <Check aria-hidden className={done ? "text-[#075E6E]" : "invisible"} />
      Hecho
    </button>
  )
}

export function Guia({
  property,
  whatsapp = contactoWhatsApp,
  setup,
}: {
  property: Property
  whatsapp?: string
  setup: (key: string) => void
}) {
  const { id, role } = property
  const owner = role === "owner"
  const { loadPlan, demo } = useSource()
  const [open, setOpen] = useState("")
  const [pro, setPro] = useState<boolean | null>()
  const [data, setData] = useState<Setup | null>()
  useEffect(() => {
    if (!owner) return
    let current = true
    loadPlan(id)
      .then((plan) => {
        if (current) setPro(plan.pro)
      })
      .catch(() => {
        if (current) setPro(null)
      })
    if (!demo)
      loadSetup(id)
        .then((value) => {
          if (current) setData(value ?? null)
        })
        .catch(() => {
          if (current) setData(null)
        })
    return () => {
      current = false
    }
  }, [id, loadPlan, owner, demo])
  const items =
    data || demo
      ? checklist(
          data ?? {
            perfil: false,
            ubicacion: false,
            tipos: false,
            unidades: false,
            fotos: false,
            cobro: false,
            politicas: false,
            publicado: false,
          },
        )
      : []
  return (
    <section aria-labelledby="guia-panel" className="space-y-3 text-base text-[#0B2A33]">
      <h2 id="guia-panel" className="text-2xl font-bold">
        Guía rápida
      </h2>
      <p>Elegí una tarea y seguí los pasos.</p>
      {guias
        .filter((g) => owner || g.id === "reservas")
        .map((g) => {
          const locked = g.id === "ical" && pro !== true
          const expanded = open === g.id
          const region = "pasos-" + g.id
          return (
            <div key={g.id} className="rounded-2xl border bg-white">
              <h3>
                <button
                  type="button"
                  disabled={locked}
                  aria-expanded={expanded}
                  aria-controls={region}
                  onClick={() => setOpen(expanded ? "" : g.id)}
                  className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl p-4 text-left hover:bg-[#F4F8F9]"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold">{g.titulo}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#E6FBFE] px-3 py-1 text-[#075E6E]">
                      {locked ? (
                        pro === false ? (
                          "Disponible en Pro"
                        ) : pro === null ? (
                          "No pudimos consultar tu plan"
                        ) : (
                          "Consultando tu plan…"
                        )
                      ) : (
                        <>
                          <Clock size={17} aria-hidden />
                          {g.minutos} min
                        </>
                      )}
                    </span>
                  </span>
                  {!locked && (
                    <ChevronDown
                      aria-hidden
                      className={expanded ? "shrink-0 rotate-180" : "shrink-0"}
                    />
                  )}
                </button>
              </h3>
              <div hidden={!expanded} id={region} className="space-y-5 p-4 pt-0">
                {!locked && (
                  <>
                    {g.nota && (
                      <p className="rounded-lg border-l-4 border-primary bg-[#E6FBFE] p-3">
                        {g.nota}
                      </p>
                    )}
                    <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                      {g.pasos.map((step, i) => {
                        const item = g.id === "alojamiento" ? items[i] : undefined
                        return (
                          <li key={step.imagen}>
                            <div className="relative mx-auto max-w-[250px]">
                              <span
                                aria-hidden
                                className="absolute grid size-10 place-items-center rounded-full bg-[#22D3EE] text-lg font-bold ring-4 ring-white"
                              >
                                {i + 1}
                              </span>
                              <Image
                                unoptimized
                                width={300}
                                height={308}
                                className="w-full"
                                src={"/guia-panel/" + step.imagen}
                                alt={step.alt}
                              />
                            </div>
                            <p className="mt-2">{step.texto}</p>
                            {item && (
                              <button className={action} onClick={() => setup(item[2])}>
                                {item[0]} →
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                    {g.id === "alojamiento" &&
                      !demo &&
                      (data ? (
                        <a
                          className={action}
                          href={data.publicado ? "/" + property.slug : "/panel/publicar#" + id}
                        >
                          {items[5][0]} →
                        </a>
                      ) : (
                        <p role="status">
                          {data === null
                            ? "No pudimos cargar los accesos. Volvé a abrir Ayuda."
                            : "Cargando accesos…"}
                        </p>
                      ))}
                    {g.id === "link" && (
                      <Link className={action} href="/guia">
                        Ver guía de Instagram y WhatsApp
                      </Link>
                    )}
                    <div className="text-right">
                      <Hecho storageKey={"guia-panel:" + id + ":" + g.id} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )
        })}
      <aside className="rounded-xl border bg-white p-4">
        <strong>En Calendario</strong>
        <p>
          Arrastrá la barra para cambiar la unidad o la fecha. Ajustá los extremos para cambiar
          la duración.
        </p>
      </aside>
      <a
        href={"https://wa.me/" + whatsapp}
        className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#075E6E] px-4 font-semibold text-white"
      >
        <MessageCircle aria-hidden />
        Escribinos por WhatsApp
      </a>
    </section>
  )
}
