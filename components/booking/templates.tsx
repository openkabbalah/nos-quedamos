"use client"
// Plantillas Pro de la página de reservas. Solo cambian la portada (paso 0): el
// buscador, la disponibilidad y los 4 pasos de reserva son los mismos para todas.
import { useState } from "react"
import "@fontsource-variable/plus-jakarta-sans"
import Image from "next/image"
import {
  CalendarDays,
  Coffee,
  Grid2x2,
  MapPin,
  PawPrint,
  Search,
  ShieldCheck,
  Sun,
  Tag,
} from "lucide-react"
import { shortDate, type Property, type StayRequest } from "@/lib/booking"
import { pesos } from "@/lib/money"
import { Details, Gallery, party } from "./property"
import { Modal, type Tab } from "./selectors"

export type TemplateProps = {
  p: Property
  r: StayRequest
  open: (tab: Tab, explore?: boolean) => void
  submit: () => void
  busy: boolean
  error: string
  demo: boolean
}
type Unit = Property["types"][number]

const font = { fontFamily: '"Plus Jakarta Sans Variable", "Inter Variable", sans-serif' }
const money = (v?: string) => (v ? pesos(BigInt(v)) : "")

function lowest(p: Property) {
  const prices = p.types.map((t) => Number(t.price)).filter((n) => n > 0)
  return prices.length ? String(Math.min(...prices)) : ""
}
function highlights(p: Property) {
  return [
    p.breakfast && ([Coffee, "Desayuno incluido"] as const),
    p.maxPets > 0 && ([PawPrint, "Mascotas bienvenidas"] as const),
    p.late && ([Sun, "Late checkout"] as const),
    p.location && ([MapPin, p.location.split(",")[0]] as const),
  ].filter(Boolean) as (readonly [typeof Coffee, string])[]
}
function photo(t: Unit, p: Property, i: number) {
  return t.photos?.[0] || p.gallery[(i + 1) % Math.max(1, p.gallery.length)] || "/sierras.svg"
}
function dates(r: StayRequest) {
  return r.checkIn && r.checkOut
    ? shortDate(r.checkIn) + " — " + shortDate(r.checkOut)
    : "Elegí las fechas"
}
function Alert({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {error}
    </p>
  ) : null
}

// Tarjeta de unidad de la vidriera: elegirla abre el selector de fechas, así el
// flujo sigue siendo fechas primero y disponibilidad real después.
function UnitTile({
  t,
  i,
  p,
  demo,
  pick,
  wide = false,
}: {
  t: Unit
  i: number
  p: Property
  demo: boolean
  pick: () => void
  wide?: boolean
}) {
  return (
    <button onClick={pick} className="group block w-full self-start text-left">
      <div
        className={
          "relative overflow-hidden rounded-2xl bg-secondary " +
          (wide ? "aspect-[4/3]" : "aspect-square")
        }
      >
        <Image
          unoptimized
          fill
          src={photo(t, p, i)}
          alt={t.name ?? ""}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
      </div>
      <h3 className="mt-3 text-[15px] font-semibold">{t.name}</h3>
      <p className="text-sm text-muted-foreground">
        {[t.capacity && "Hasta " + t.capacity + " personas", t.beds]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {t.price && (
        <p className="mt-1 text-sm">
          <span className="text-muted-foreground">desde </span>
          <strong>{money(t.price)}</strong> noche
          {demo && <span className="text-muted-foreground"> · estimada</span>}
        </p>
      )}
    </button>
  )
}

function Mosaic({ p }: { p: Property }) {
  const [all, show] = useState(false)
  const pics = p.gallery.length ? p.gallery : ["/sierras.svg"]
  return (
    <>
      <div
        className={
          pics.length > 1 ? "grid gap-2 overflow-hidden rounded-3xl sm:grid-cols-2" : ""
        }
      >
        <Gallery name={p.name} photos={p.gallery} video={p.video} />
        {pics.length > 1 && (
          <div className="relative hidden grid-cols-2 grid-rows-2 gap-2 sm:grid">
            {pics.slice(1, 5).map((src, i) => (
              <div
                key={src + i}
                className={
                  "relative bg-secondary " +
                  (pics.length === 2
                    ? "col-span-2 row-span-2"
                    : pics.length === 3
                      ? "row-span-2"
                      : pics.length === 4 && i === 0
                        ? "row-span-2"
                        : "")
                }
              >
                <Image
                  unoptimized
                  fill
                  src={src}
                  alt={p.name + " · foto " + (i + 2)}
                  className="object-cover"
                />
              </div>
            ))}
            <button
              onClick={() => show(true)}
              className="absolute right-4 bottom-4 flex items-center gap-2 rounded-lg border border-foreground bg-white px-4 py-2 text-sm font-semibold"
            >
              <Grid2x2 size={16} /> Ver las {pics.length} fotos
            </button>
          </div>
        )}
      </div>
      {all && (
        <Modal title="Fotos" onClose={() => show(false)}>
          <div className="mt-8">
            <Gallery name={p.name} photos={p.gallery} video={p.video} />
          </div>
        </Modal>
      )}
    </>
  )
}

function Fields({
  r,
  open,
  stacked,
}: Pick<TemplateProps, "r" | "open"> & { stacked?: boolean }) {
  const cell = "p-3 text-left text-sm hover:bg-secondary/50"
  const label = "block text-[10px] font-bold tracking-wider uppercase"
  return (
    <div className="overflow-hidden rounded-xl border border-foreground/30">
      <div className={stacked ? "" : "grid grid-cols-2"}>
        <button className={cell + " w-full"} onClick={() => open("Llegada")}>
          <span className={label}>Llegada</span>
          {r.checkIn ? shortDate(r.checkIn) : "Agregá fecha"}
        </button>
        <button
          className={cell + " w-full " + (stacked ? "border-t" : "border-l")}
          onClick={() => open(r.checkIn ? "Salida" : "Llegada")}
        >
          <span className={label}>Salida</span>
          {r.checkOut ? shortDate(r.checkOut) : "Agregá fecha"}
        </button>
      </div>
      <button className={cell + " w-full border-t"} onClick={() => open("Huéspedes")}>
        <span className={label}>Huéspedes</span>
        {party(r)}
      </button>
    </div>
  )
}

function MobileBar({
  p,
  r,
  open,
  submit,
  busy,
  demo,
  narrow = false,
}: TemplateProps & { narrow?: boolean }) {
  const from = lowest(p)
  const ready = r.checkIn && r.checkOut
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-white px-5 py-3 shadow-[0_-4px_20px_rgb(0_0_0/0.06)]">
      <div
        className={
          "mx-auto flex items-center justify-between gap-3 " + (narrow ? "max-w-2xl" : "")
        }
      >
        <button className="min-w-0 text-left" onClick={() => open("Llegada")}>
          {ready ? (
            <strong className="block text-sm">{dates(r)}</strong>
          ) : (
            from && (
              <span className="block text-sm">
                desde <strong className="text-base">{money(from)}</strong> noche
                {demo && " · estimada"}
              </span>
            )
          )}
          <span className="text-xs underline">{ready ? party(r) : "Elegí las fechas"}</span>
        </button>
        <button
          disabled={busy}
          onClick={ready ? submit : () => open("Llegada")}
          className="shrink-0 rounded-xl bg-primary px-5 py-3 font-semibold text-primary-foreground"
        >
          {busy ? "Buscando…" : "Ver disponibilidad"}
        </button>
      </div>
    </div>
  )
}

export function GaleriaTemplate(props: TemplateProps) {
  const { p, r, open, submit, busy, error, demo } = props
  const from = lowest(p)
  const pick = () => open("Llegada")
  return (
    <div style={font} className="pb-24 lg:pb-0">
      <h1 className="text-2xl font-semibold sm:text-[28px]">{p.name}</h1>
      <p className="mt-1 mb-5 flex items-center gap-1 text-sm font-medium underline underline-offset-2">
        <MapPin size={15} /> {p.location}
      </p>
      <Mosaic p={p} />
      <div className="mt-10 grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_370px]">
        <div className="min-w-0">
          <div className="grid gap-5 border-b pb-8">
            <div className="flex gap-4">
              <ShieldCheck className="mt-0.5 shrink-0" />
              <div>
                <strong>Reservás directo con los dueños</strong>
                <p className="text-sm text-muted-foreground">
                  Sin intermediarios ni comisiones: el mejor precio está acá.
                </p>
              </div>
            </div>
            {p.promo && (
              <div className="flex gap-4">
                <Tag className="mt-0.5 shrink-0" />
                <div>
                  <strong>{p.promo}</strong>
                  <p className="text-sm text-muted-foreground">
                    Se aplica solo al elegir las fechas.
                  </p>
                </div>
              </div>
            )}
            {highlights(p)
              .slice(0, 2)
              .map(([Icon, text]) => (
                <div key={text} className="flex gap-4">
                  <Icon className="mt-0.5 shrink-0" />
                  <strong>{text}</strong>
                </div>
              ))}
          </div>
          <p className="border-b py-8 leading-7 whitespace-pre-line">{p.description}</p>
          <h2 className="mt-8 mb-5 text-[22px]">Elegí dónde quedarte</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {p.types.map((t, i) => (
              <UnitTile key={t.id} t={t} i={i} p={p} demo={demo} pick={pick} />
            ))}
          </div>
          <Details p={p} compact />
        </div>
        <aside className="hidden rounded-2xl border bg-white p-6 shadow-[0_6px_16px_rgb(0_0_0/0.12)] lg:sticky lg:top-6 lg:block">
          {from && (
            <p className="mb-5">
              <span className="text-sm text-muted-foreground">desde </span>
              <strong className="text-2xl">{money(from)}</strong> noche
              {demo && <span className="text-sm text-muted-foreground"> · estimada</span>}
            </p>
          )}
          <Fields r={r} open={open} />
          <button
            disabled={busy}
            onClick={submit}
            className="mt-4 w-full rounded-xl bg-primary py-3.5 font-semibold text-primary-foreground disabled:opacity-70"
          >
            {busy ? "Buscando…" : "Ver disponibilidad"}
          </button>
          <Alert error={error} />
          <p className="mt-3 text-center text-sm text-muted-foreground">
            Todavía no se te cobra nada
          </p>
          <button
            className="mt-4 w-full text-center text-sm underline"
            onClick={() => open("Llegada", true)}
          >
            ¿Sin fechas? Explorá el calendario con precios
          </button>
        </aside>
      </div>
      <div className="lg:hidden">
        <Alert error={error} />
        <MobileBar {...props} />
      </div>
    </div>
  )
}

export function ExplorarTemplate(props: TemplateProps) {
  const { p, r, open, submit, busy, error, demo } = props
  const pick = () => open("Llegada")
  const segment = "min-w-0 flex-1 px-5 py-3 text-left hover:bg-secondary/50 rounded-full"
  const label = "block text-xs font-bold"
  return (
    <div style={font}>
      <section className="relative -mx-4 -mt-5 h-[380px] overflow-hidden sm:-mx-7 sm:-mt-9 sm:h-[460px] sm:rounded-b-[2rem]">
        <Image
          unoptimized
          fill
          priority
          src={p.gallery[0] || "/sierras.svg"}
          alt={p.name}
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/60" />
        <div className="absolute inset-x-0 bottom-20 px-6 text-white sm:bottom-24 sm:px-12">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{p.name}</h1>
          <p className="mt-2 flex items-center gap-1 sm:text-lg">
            <MapPin size={17} /> {p.location}
          </p>
        </div>
      </section>
      <div className="relative z-10 mx-auto -mt-10 max-w-4xl">
        <div className="flex flex-col gap-1 rounded-3xl bg-white p-2 shadow-[0_10px_30px_rgb(0_0_0/0.18)] sm:flex-row sm:items-center sm:rounded-full">
          <button className={segment} onClick={() => open("Llegada")}>
            <span className={label}>Llegada</span>
            <span className="text-sm text-muted-foreground">
              {r.checkIn ? shortDate(r.checkIn) : "¿Cuándo llegás?"}
            </span>
          </button>
          <button className={segment} onClick={() => open(r.checkIn ? "Salida" : "Llegada")}>
            <span className={label}>Salida</span>
            <span className="text-sm text-muted-foreground">
              {r.checkOut ? shortDate(r.checkOut) : "¿Cuándo te vas?"}
            </span>
          </button>
          <button className={segment} onClick={() => open("Huéspedes")}>
            <span className={label}>Huéspedes</span>
            <span className="text-sm text-muted-foreground">{party(r)}</span>
          </button>
          <button
            disabled={busy}
            onClick={submit}
            className="flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-4 font-bold text-primary-foreground disabled:opacity-70"
          >
            <Search size={18} /> {busy ? "Buscando…" : "Buscar"}
          </button>
        </div>
        <Alert error={error} />
        <button
          className="mt-3 w-full text-center text-sm underline"
          onClick={() => open("Llegada", true)}
        >
          ¿Sin fechas definidas? Mirá el calendario con precios
        </button>
      </div>
      <div className="mt-10 flex flex-wrap gap-2">
        {p.promo && (
          <span className="rounded-full bg-[#fdeee7] px-4 py-2 text-sm font-bold text-[#9a3d1c]">
            {p.promo}
          </span>
        )}
        {highlights(p).map(([Icon, text]) => (
          <span
            key={text}
            className="flex items-center gap-2 rounded-full border bg-white px-4 py-2 text-sm font-semibold"
          >
            <Icon size={15} /> {text}
          </span>
        ))}
      </div>
      <h2 className="mt-10 text-2xl font-extrabold">Nuestros alojamientos</h2>
      <p className="mb-6 text-muted-foreground">
        Elegí tus fechas y te mostramos cuáles están libres y el precio final.
      </p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {p.types.map((t, i) => (
          <article key={t.id} className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <div className="p-3 pb-0">
              <UnitTile t={t} i={i} p={p} demo={demo} pick={pick} wide />
            </div>
            <div className="px-4 pt-2 pb-4">
              <button
                onClick={pick}
                className="w-full rounded-xl border border-primary py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-primary-foreground"
              >
                Ver fechas libres
              </button>
            </div>
          </article>
        ))}
      </div>
      {p.video ? (
        <div className="mt-10">
          <Gallery name={p.name} photos={p.gallery} video={p.video} />
        </div>
      ) : (
        p.gallery.length > 2 && (
          <>
            <h2 className="mt-14 mb-5 text-2xl font-extrabold">Lo que vas a disfrutar</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {p.gallery.slice(1, 5).map((src, i) => (
                <div key={src} className="relative aspect-square overflow-hidden rounded-2xl">
                  <Image
                    unoptimized
                    fill
                    src={src}
                    alt={p.name + " · foto " + (i + 2)}
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </>
        )
      )}
      <h2 className="mt-14 text-2xl font-extrabold">Sobre el lugar</h2>
      <p className="mt-3 max-w-3xl leading-7 whitespace-pre-line">{p.description}</p>
      <Details p={p} compact />
    </div>
  )
}

export function CompactaTemplate(props: TemplateProps) {
  const { p, error, demo } = props
  const pick = () => props.open("Llegada")
  return (
    <div style={font} className="mx-auto max-w-2xl pb-28">
      <Gallery name={p.name} photos={p.gallery} video={p.video} />
      <h1 className="mt-6 text-2xl leading-tight font-bold sm:text-3xl">{p.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{p.location}</p>
      <div className="mt-4 flex flex-wrap gap-2 border-b pb-5">
        {highlights(p).map(([Icon, text]) => (
          <span
            key={text}
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px]"
          >
            <Icon size={14} /> {text}
          </span>
        ))}
      </div>
      {p.promo && (
        <div className="flex items-center gap-4 border-b py-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
            <CalendarDays size={20} />
          </span>
          <div>
            <strong>{p.promo}</strong>
            <p className="text-sm text-muted-foreground">
              Se aplica solo al elegir las fechas
            </p>
          </div>
        </div>
      )}
      <h2 className="mt-7 mb-4 text-xl">Alojamientos</h2>
      <div className="-mr-4 flex snap-x gap-4 overflow-x-auto pr-4 pb-2 [scrollbar-width:none] sm:-mr-7">
        {p.types.map((t, i) => (
          <div key={t.id} className="w-60 shrink-0 snap-start">
            <UnitTile t={t} i={i} p={p} demo={demo} pick={pick} wide />
          </div>
        ))}
      </div>
      <h2 className="mt-8 mb-2 text-xl">Sobre el lugar</h2>
      <p className="leading-7 whitespace-pre-line">{p.description}</p>
      <ul className="mt-6 divide-y text-[15px]">
        {(
          [
            ["Seña para reservar", p.percent ? p.percent + "%" : ""],
            ["Reservás con", "los dueños, sin comisiones"],
          ] as const
        ).map(
          ([k, v]) =>
            v && (
              <li key={k} className="flex justify-between gap-4 py-3.5">
                <span>{k}</span>
                <strong className="text-right font-semibold">{v}</strong>
              </li>
            ),
        )}
      </ul>
      <Details p={p} compact />
      <Alert error={error} />
      <MobileBar {...props} narrow />
    </div>
  )
}

export function TemplateView(props: TemplateProps & { template: string }) {
  if (props.template === "galeria") return <GaleriaTemplate {...props} />
  if (props.template === "explorar") return <ExplorarTemplate {...props} />
  return <CompactaTemplate {...props} />
}
