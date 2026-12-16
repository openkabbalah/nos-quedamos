import { gallerySlide } from "@/lib/gallery"
import { Lightbox } from "./lightbox"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  MapPin,
  Grid2x2,
  Share2,
  ChevronLeft,
  ChevronRight,
  Sunrise,
  Clock,
  Coffee,
  PawPrint,
  Info,
  ShieldCheck,
  Sun,
  CalendarDays,
  ChevronDown,
  Users,
  Search,
  Tag,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { shortDate, type Property, type StayRequest } from "@/lib/booking"
import { type Tab } from "./selectors"
import { Reviews } from "./reviews"

export function Branding({ p }: { p: Property }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: p.name, url: location.href })
      else {
        await navigator.clipboard.writeText(location.href)
        setCopied(true)
      }
    } catch {}
  }
  return (
    <header className="border-b border-black/5 bg-card/80 backdrop-blur">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-7 h-20 text-primary">
        <a
          href=""
          className="flex items-center gap-2 font-semibold text-2xl sm:text-3xl"
          style={{ fontFamily: "var(--display)" }}
        >
          {p.logo ? (
            <Image unoptimized width={42} height={42} src={p.logo} alt="" />
          ) : (
            <Sunrise size={36} strokeWidth={1.4} />
          )}{" "}
          {p.name}
        </a>
        <button className="flex items-center gap-2 py-2 text-sm font-medium" onClick={share}>
          <Share2 size={17} />
          {copied ? "Copiado" : "Compartir"}
        </button>
      </div>
    </header>
  )
}

export function Gallery({
  photos,
  video,
  videoLast,
  name,
  small = false,
}: {
  photos: string[]
  video?: string
  videoLast?: boolean
  name: string
  small?: boolean
}) {
  const [index, set] = useState(0)
  const [open, show] = useState(false)
  const { count, photoIndex, isVideo } = gallerySlide(index, photos.length, !!video, videoLast)
  const nav = "rounded-full bg-white/95 p-2 text-foreground shadow"
  return (
    <div className="relative overflow-hidden rounded-3xl bg-secondary">
      <div className={small ? "aspect-[2.5]" : "aspect-[1.48] sm:aspect-[1.65]"}>
        {isVideo ? (
          <video
            aria-label={"Video de " + name}
            controls
            playsInline
            preload="metadata"
            poster={photos[0]}
            src={video}
            className="h-full w-full bg-black object-contain"
          />
        ) : (
          <Image
            unoptimized
            priority={!small}
            fill
            className="object-cover"
            src={photos[photoIndex] || "/sierras.svg"}
            alt={name + " · foto " + (photoIndex + 1)}
          />
        )}
        {!isVideo && photos[photoIndex] && (
          <button
            type="button"
            aria-label={"Ampliar foto de " + name}
            className="absolute inset-0 cursor-zoom-in! focus-visible:-outline-offset-4"
            onClick={() => show(true)}
          />
        )}
      </div>
      {!small && photos.length > 1 && (
        <button
          type="button"
          onClick={() => show(true)}
          className="absolute top-3 left-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-semibold shadow"
        >
          <Grid2x2 size={16} />
          Ver las {photos.length} fotos
        </button>
      )}
      {open && <Lightbox photos={photos} index={photoIndex} onClose={() => show(false)} />}
      {count > 1 && (
        <>
          <div className="pointer-events-none absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <button
              className={"pointer-events-auto " + nav}
              aria-label="Foto anterior"
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                set((index + count - 1) % count)
              }}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className={"pointer-events-auto " + nav}
              aria-label="Foto siguiente"
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                set((index + 1) % count)
              }}
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-black/55 px-3 py-1 text-xs text-white">
            {index + 1} / {count}
          </span>
        </>
      )}
    </div>
  )
}

export function SearchCard({
  p,
  request,
  open,
  submit,
  busy,
  error,
}: {
  p: Property
  request: StayRequest
  open: (tab: Tab, explore?: boolean) => void
  submit: () => void
  busy: boolean
  error: string
}) {
  const fields = [
    ["Llegada", CalendarDays, request.checkIn ? shortDate(request.checkIn) : "Agregá fecha"],
    ["Salida", CalendarDays, request.checkOut ? shortDate(request.checkOut) : "Agregá fecha"],
    ["Huéspedes", Users, party(request)],
  ] as const
  const pick = (label: Tab) => open(label === "Salida" && !request.checkIn ? "Llegada" : label)
  return (
    <aside className="rounded-3xl bg-card p-5 shadow-[0_8px_30px_rgb(0_0_0/0.06)] sm:p-7 lg:sticky lg:top-6">
      <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
        Reservá directo
      </p>
      <h1
        className="mt-1 text-[2.6rem] leading-[1.05] text-primary"
        style={{ fontFamily: "var(--display)" }}
      >
        {p.name}
      </h1>
      <div className="mt-2 mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <MapPin size={16} />
        {p.location}
      </div>
      <div className="overflow-hidden rounded-2xl border">
        <div className="grid grid-cols-2">
          {fields.slice(0, 2).map(([label, Icon, value], i) => (
            <button
              key={label}
              onClick={() => pick(label)}
              className={
                "flex items-center gap-2 p-3.5 text-left text-sm hover:bg-secondary/60 " +
                (i ? "border-l" : "")
              }
            >
              <Icon className="shrink-0 text-primary" size={18} />
              <span className="min-w-0">
                <strong className="block text-[11px] font-semibold tracking-wide uppercase">
                  {label}
                </strong>
                <span className="block truncate text-muted-foreground">{value}</span>
              </span>
            </button>
          ))}
        </div>
        {fields.slice(2).map(([label, Icon, value]) => (
          <button
            key={label}
            onClick={() => pick(label)}
            className="flex w-full items-center gap-2 border-t p-3.5 text-left text-sm hover:bg-secondary/60"
          >
            <Icon className="shrink-0 text-primary" size={18} />
            <span className="grow">
              <strong className="block text-[11px] font-semibold tracking-wide uppercase">
                {label}
              </strong>
              <span className="text-muted-foreground">{value}</span>
            </span>
            <ChevronDown size={16} />
          </button>
        ))}
      </div>
      <Button
        className="mt-5 min-h-12 w-full rounded-full text-base"
        disabled={busy}
        onClick={submit}
      >
        <Search />
        {busy ? "Buscando…" : "Consultar disponibilidad"}
      </Button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <button
        className="mt-5 w-full text-center text-sm text-primary"
        onClick={() => open("Llegada", true)}
      >
        ¿Sin fechas definidas?{" "}
        <span className="font-medium underline underline-offset-4">Explorá el calendario</span>
      </button>
      <p className="mt-5 flex items-center justify-center gap-2 border-t pt-4 text-xs text-muted-foreground">
        <ShieldCheck size={14} /> Sin comisiones: reservás con los dueños
      </p>
    </aside>
  )
}

export function party(r: StayRequest) {
  return [
    [r.adults, "adulto"],
    [r.children, "niño"],
    [r.babies, "bebé"],
    [r.pets, "mascota"],
  ]
    .map(([n, label]) => (n ? n + " " + label + (n === 1 ? "" : "s") : ""))
    .filter(Boolean)
    .join(", ")
}
export function Details({ p, compact = false }: { p: Property; compact?: boolean }) {
  const [more, toggle] = useState(false)
  const point = p.lat != null && p.lng != null ? p.lat + "," + p.lng : null
  const cards = [
    [Clock, "Check-in", p.arrival],
    [Clock, "Check-out", p.departure],
    [Sun, "Late checkout", p.late],
    [Coffee, "Desayuno", p.breakfast],
    [PawPrint, "Mascotas", p.pets],
    [MapPin, "Ubicación", point ? null : p.location],
    [CalendarDays, "Política de cancelación", p.policies],
    [Info, "Otras consideraciones", p.notes],
    [ShieldCheck, "Privacidad", p.privacy],
  ] as const
  return (
    <>
      {!compact && (
        <>
          {p.promo && (
            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-[#f6e3d4] px-5 py-4 text-sm font-medium text-[#874224]">
              <Tag size={19} />
              {p.promo}
            </div>
          )}
          <h2 className="mt-8 text-3xl text-primary" style={{ fontFamily: "var(--display)" }}>
            Sobre el alojamiento
          </h2>
          <p className={"my-3 leading-7 " + (more ? "" : "line-clamp-3")}>{p.description}</p>
          {p.description?.length > 150 && (
            <button
              className="font-medium text-primary underline underline-offset-4"
              onClick={() => toggle(!more)}
            >
              {more ? "Ver menos" : "Seguir leyendo"}
            </button>
          )}
        </>
      )}
      <Reviews p={p} />
      {point && (
        <section className="my-7 space-y-3">
          <h2 className="text-2xl">Ubicación</h2>
          {p.location && <p>{p.location}</p>}
          <iframe
            title={"Mapa de " + p.name}
            loading="lazy"
            className="h-64 w-full rounded-2xl border-0"
            src={"https://www.google.com/maps?q=" + point + "&output=embed"}
          />
          <a
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground"
            target="_blank"
            rel="noopener noreferrer"
            href={"https://www.google.com/maps/dir/?api=1&destination=" + point}
          >
            <MapPin size={18} /> Cómo llegar
          </a>
        </section>
      )}
      {compact && <h2 className="mt-10 mb-1 text-2xl">Lo que tenés que saber</h2>}
      <div className="my-7 grid gap-3 sm:grid-cols-2">
        {cards.map(
          ([Icon, title, body]) =>
            body && (
              <article
                key={title}
                className="flex gap-4 rounded-2xl bg-card p-5 text-sm shadow-[0_2px_12px_rgb(0_0_0/0.04)]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                  <Icon size={19} />
                </span>
                <div className="min-w-0">
                  <h3 className="mb-1 text-base">{title}</h3>
                  {body}
                  {title === "Ubicación" && (
                    <a
                      href={
                        "https://www.google.com/maps/search/?api=1&query=" +
                        encodeURIComponent(body)
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 block underline"
                    >
                      Ver en el mapa
                    </a>
                  )}
                </div>
              </article>
            ),
        )}
      </div>
      <Link href="/" className="text-xs text-muted-foreground">
        Reservas con Nos Quedamos
      </Link>
      {p.whatsapp && (
        <a
          href={"https://wa.me/" + p.whatsapp.replace(/\D/g, "")}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Escribinos por WhatsApp"
          className={
            "fixed right-4 z-40 rounded-full bg-primary p-3.5 text-primary-foreground shadow-lg " +
            (compact ? "bottom-24" : "bottom-5")
          }
        >
          <svg
            aria-hidden="true"
            width="28"
            height="28"
            fill="currentColor"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
          </svg>
        </a>
      )}
    </>
  )
}
