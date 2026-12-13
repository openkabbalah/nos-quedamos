import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  MapPin,
  Share2,
  ChevronLeft,
  ChevronRight,
  Play,
  Sunrise,
  MessageCircle,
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
import { Modal, type Tab } from "./selectors"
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
  name,
  small = false,
}: {
  photos: string[]
  video?: string
  name: string
  small?: boolean
}) {
  const [index, set] = useState(0)
  const [playing, play] = useState(false)
  const nav = "rounded-full bg-white/95 p-2 text-foreground shadow"
  return (
    <div className="relative overflow-hidden rounded-3xl bg-secondary">
      <div className={small ? "aspect-[2.5]" : "aspect-[1.48] sm:aspect-[1.65]"}>
        <Image
          unoptimized
          priority={!small}
          fill
          className="object-cover"
          src={photos[index] || "/sierras.svg"}
          alt={name + " · foto " + (index + 1)}
        />
      </div>
      {photos.length > 1 && (
        <>
          <div className="absolute inset-x-3 top-1/2 flex -translate-y-1/2 justify-between">
            <button
              className={nav}
              aria-label="Foto anterior"
              onClick={() => set((index + photos.length - 1) % photos.length)}
            >
              <ChevronLeft size={20} />
            </button>
            <button
              className={nav}
              aria-label="Foto siguiente"
              onClick={() => set((index + 1) % photos.length)}
            >
              <ChevronRight size={20} />
            </button>
          </div>
          <span className="absolute bottom-4 right-4 rounded-full bg-black/55 px-3 py-1 text-xs text-white">
            {index + 1} / {photos.length}
          </span>
        </>
      )}
      {video && (
        <button
          className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium"
          onClick={() => play(true)}
        >
          <Play size={14} fill="currentColor" />
          Ver video
        </button>
      )}
      {playing && (
        <Modal title="Recorrido" onClose={() => play(false)}>
          <video autoPlay muted playsInline controls src={video} className="mt-7 w-full" />
        </Modal>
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
  const cards = [
    [Clock, "Check-in", p.arrival],
    [Clock, "Check-out", p.departure],
    [Sun, "Late checkout", p.late],
    [Coffee, "Desayuno", p.breakfast],
    [PawPrint, "Mascotas", p.pets],
    [MapPin, "Ubicación", p.location],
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
          aria-label="Consultar por WhatsApp"
          className={
            "fixed right-4 z-40 rounded-full bg-primary p-4 text-white shadow-lg " +
            (compact ? "bottom-24" : "bottom-5")
          }
        >
          <MessageCircle />
        </a>
      )}
    </>
  )
}
