"use client"
import { WatchCounts } from "./watch-counts"
import { Guia } from "./guia"
import { SetupList, Tour } from "./tour"
import { firstStep, type Step } from "@/lib/tour"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import {
  CalendarDays,
  LayoutDashboard,
  CalendarCheck,
  ChartColumn,
  Users,
  Brush,
  Compass,
  UsersRound,
  Settings as SettingsIcon,
  CircleHelp,
  LogOut,
  Plus,
  Ellipsis,
  Sunrise,
  Wifi,
  WifiOff,
  Sparkles,
  Palette,
  Images,
  MapPin,
  Star,
  Tag,
} from "lucide-react"
import { Operations } from "./operations"
import { Button } from "@/components/ui/button"
import { signOut } from "@/app/auth/actions"
import { InstallPanel, NotifyPanel } from "@/components/panel/install"
import { useSource, PanelSourceProvider } from "./source"
import { directReads } from "./direct"
import {
  states,
  cleaningStates,
  shift,
  offset,
  dateLabel,
  type Property,
  type Detail,
  type CalendarData,
  type CleaningRow,
  type Save,
} from "@/lib/panel"
import { Timeline } from "./timeline"
import { BookingModal, Dialog, EditorModal, type Editor } from "./modals"
import { Settings } from "./settings"
import { Plan } from "./plan"
import { ReviewsPanel } from "./reviews-panel"
import { Reports } from "./reports"
import { Offers } from "./offers"
import { Help } from "./help"
import { pages } from "@/lib/help"
import "./panel.css"

const navigation = [
  ["Inicio", LayoutDashboard],
  ["Calendario", CalendarDays],
  ["Reservas", CalendarCheck],
  ["Métricas", ChartColumn],
  ["Clientes", Users],
  ["Limpieza", Brush],
  ["Experiencias", Compass],
  ["Grupos", UsersRound],
  ["Reseñas", Star],
  ["Ofertas", Tag],
  ["Fotos", Images],
  ["Ubicación", MapPin],
  ["Diseño", Palette],
  ["Plan", Sparkles],
  ["Ajustes", SettingsIcon],
  ["Ayuda", CircleHelp],
] as const
type Page = (typeof navigation)[number][0]
type Props = {
  seen?: string[]
  whatsapp?: string
  properties: Property[]
  email: string
  today: string
  url: string
  anonKey: string
  vapid?: string
}
export function Panel(props: Props) {
  const [id, select] = useState(props.properties[0].id)
  const [closed, setClosed] = useState(false)
  const property = props.properties.find((p) => p.id === id) ?? props.properties[0]
  const base = useSource()
  const source = useMemo(
    () => (base.demo ? base : { ...base, ...directReads(props.url, props.anonKey) }),
    [base, props.url, props.anonKey],
  )
  return (
    <PanelSourceProvider value={source}>
      <Workspace
        {...props}
        seen={closed ? undefined : props.seen}
        endGuide={() => setClosed(true)}
        key={property.id}
        property={property}
        select={select}
      />
    </PanelSourceProvider>
  )
}

function Workspace({
  whatsapp,
  properties,
  seen,
  endGuide,
  email,
  today,
  url,
  anonKey,
  vapid,
  property: p,
  select,
}: Props & { endGuide: () => void; property: Property; select: (id: string) => void }) {
  const src = useSource()
  const owner = p.role === "owner"
  const cleaner = p.role === "housekeeping"
  const [step, setStep] = useState<Step | undefined>(() =>
    !cleaner && !src.demo && seen ? firstStep(owner, seen) : undefined,
  )
  const [tab, setTab] = useState(step === "tarifas" ? "rates" : "properties")
  const [page, setPage] = useState<Page>(
    cleaner
      ? "Limpieza"
      : step === "reservas"
        ? "Reservas"
        : step === "tarifas"
          ? "Ajustes"
          : step === "publicar"
            ? "Inicio"
            : "Calendario",
  )
  const [more, setMore] = useState(false)
  const [day, onDay] = useState(today)
  const [data, setData] = useState<CalendarData>()
  const [clean, setClean] = useState<CleaningRow[]>([])
  const [detail, setDetail] = useState<Detail>()
  const [selected, choose] = useState("")
  const [editor, setEditor] = useState<Editor>()
  const [error, showError] = useState("")
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState(false)
  const [epoch, bump] = useState(0)
  const refresh = useCallback(() => bump((i) => i + 1), [])
  const start = shift(today, Math.floor(offset(today, day) / 30) * 30 - 10)
  const end = shift(start, 75)
  const close = () => {
    choose("")
    setDetail(undefined)
    setEditor(undefined)
    showError("")
  }
  const go = (value: Page) => {
    close()
    setMore(false)
    setTab("properties")
    setPage(value)
    onDay(today)
  }
  const setup = (key: string) => {
    go(key === "photos" ? "Fotos" : key === "location" ? "Ubicación" : "Ajustes")
    setTab(key)
    window.scrollTo(0, 0)
  }
  const move = (next?: Step) => {
    setStep(next)
    if (!next) {
      endGuide()
      requestAnimationFrame(() => document.getElementById("open-guide")?.focus())
      return
    }
    if (next === "tarifas") setup("rates")
    else go(next === "publicar" ? "Inicio" : next === "reservas" ? "Reservas" : "Calendario")
  }
  const open = (id: string) => {
    showError("")
    choose(id)
  }
  const edit = (unit: string, date: string) => {
    showError("")
    setEditor({ kind: "new", unit, date })
  }

  useEffect(() => {
    // El panel de muestra no tiene sesión ni tiempo real.
    if (src.demo) return
    const client = createBrowserClient(url, anonKey)
    let timer: ReturnType<typeof setTimeout>
    let connected = false
    const channel = client
      .channel("calendar-" + p.id)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "panel_changes",
          filter: "property_id=eq." + p.id,
        },
        () => {
          clearTimeout(timer)
          timer = setTimeout(refresh, 100)
        },
      )
      .subscribe((state) => {
        connected = state === "SUBSCRIBED"
        setLive(connected)
        if (state === "SUBSCRIBED") refresh()
      })
    // Con la pestaña oculta no se consulta. Cada 30 s solo si se cayó el tiempo real.
    const visible = () => {
      if (!document.hidden) refresh()
    }
    const fallback = setInterval(() => {
      if (!connected) visible()
    }, 30000)
    const review = setInterval(visible, 300000)
    document.addEventListener("visibilitychange", visible)
    window.addEventListener("focus", refresh)
    return () => {
      clearTimeout(timer)
      clearInterval(fallback)
      clearInterval(review)
      document.removeEventListener("visibilitychange", visible)
      window.removeEventListener("focus", refresh)
      void client.removeChannel(channel)
    }
  }, [p.id, refresh, url, anonKey, src.demo])
  useEffect(() => {
    let current = true
    const fail = () => {
      if (current)
        showError("No pudimos actualizar el panel. Revisá tu sesión e intentá de nuevo.")
    }
    if (!cleaner)
      src
        .loadCalendar(p.id, start, end)
        .then((v) => {
          if (current) setData(v)
        })
        .catch(fail)
    if (page === "Limpieza")
      src
        .loadCleaning(p.id)
        .then((v) => {
          if (current) setClean(v)
        })
        .catch(fail)
    if (selected)
      src
        .loadBooking(p.id, selected)
        .then((v) => {
          if (current) setDetail(v)
        })
        .catch(fail)
    return () => {
      current = false
    }
  }, [start, end, p.id, epoch, page, selected, cleaner, src])
  const save: Save = async (cmd, keep = false) => {
    if (busy) return false
    setBusy(true)
    showError("")
    try {
      const message = await src.apply(p.id, cmd)
      if (message) {
        showError(message)
        refresh()
        return false
      }
      if (!keep) close()
      refresh()
      return true
    } catch {
      showError("No se guardó el cambio. Revisá tu conexión.")
      return false
    } finally {
      setBusy(false)
    }
  }
  const nav = navigation.filter(([name]) =>
    src.demo && name === "Ofertas"
      ? false
      : cleaner
        ? name === "Limpieza"
        : owner ||
          ![
            "Fotos",
            "Ubicación",
            "Ajustes",
            "Métricas",
            "Plan",
            "Diseño",
            "Reseñas",
            "Ofertas",
          ].includes(name),
  )
  const menu = (
    <>
      <label className="block text-xs font-medium text-muted-foreground">
        Alojamiento
        <select
          value={p.id}
          onChange={(e) => select(e.target.value)}
          className="font-semibold text-foreground"
        >
          {properties.map((prop) => (
            <option value={prop.id} key={prop.id}>
              {prop.name}
            </option>
          ))}
        </select>
      </label>
      <nav className="my-6 grid gap-1">
        {nav.map(([title, Icon]) => (
          <button
            key={title}
            aria-current={page === title ? "page" : undefined}
            onClick={() => go(title)}
            className={
              "flex items-center gap-3 rounded-xl p-3 text-sm font-medium " +
              (page === title ? "bg-secondary text-link" : "hover:bg-background")
            }
          >
            <Icon size={18} />
            {title}
          </button>
        ))}
        {owner && !src.demo && (
          <a
            className="rounded-xl p-3 text-sm font-medium hover:bg-background"
            href={"/panel/referidos?p=" + p.id}
          >
            Referidos
          </a>
        )}
        {owner && !src.demo && (
          <Link
            className="rounded-xl p-3 text-sm font-medium hover:bg-background"
            href="/panel/publicar"
          >
            Revisar borradores
          </Link>
        )}
      </nav>
      {!src.demo && (
        <Link className="inline-block p-2 text-sm underline" href="/auth/cuenta?next=/panel">
          Cambiar contraseña
        </Link>
      )}
      {!src.demo && <InstallPanel />}
      {!src.demo && <NotifyPanel vapid={vapid} />}
      {src.demo ? (
        <p className="mt-auto border-t pt-4 text-sm text-muted-foreground">{email}</p>
      ) : (
        <form
          action={signOut}
          className="mt-auto flex items-center justify-between gap-2 border-t pt-4 text-sm"
        >
          <span className="truncate">{email}</span>
          <input type="hidden" name="next" value="/panel" />
          <button className="control" aria-label="Cerrar sesión">
            <LogOut size={16} />
          </button>
        </form>
      )}
    </>
  )
  const all = data?.bookings ?? []
  const list = all.filter((b, i) => all.findIndex((x) => x.id === b.id) === i)

  const add = () => {
    if (data?.units.length) edit(data.units[0].id, day)
  }
  return (
    <div className="staff flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-auto border-r bg-white p-5 lg:flex">
        <div className="mb-8 flex items-center gap-2 text-lg font-bold tracking-tight text-link">
          <Sunrise />
          Nos Quedamos
        </div>
        {menu}
      </aside>
      <main className="min-w-0 flex-1 px-3 pt-5 pb-28 sm:px-7 lg:p-9">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 flex items-center gap-2 text-sm text-link">
              {p.name}
              {live ? (
                <Wifi size={15} aria-label="En vivo" />
              ) : (
                <WifiOff size={15} aria-label="Actualización periódica" />
              )}
            </p>
            <h1 className="text-3xl">{page}</h1>
          </div>
          {!cleaner && (
            <Button
              className="hidden sm:inline-flex"
              disabled={!data?.units.length}
              onClick={add}
            >
              <Plus />
              Nueva reserva
            </Button>
          )}
          {!src.demo && !cleaner && (
            <Button
              id="open-guide"
              variant="outline"
              aria-haspopup="dialog"
              onClick={() => move("calendario")}
            >
              <CircleHelp />
              Ver guía
            </Button>
          )}
        </header>
        {pages[page] && (
          <p className="-mt-4 mb-5 max-w-2xl text-sm text-muted-foreground">{pages[page]}</p>
        )}
        {page === "Inicio" && (
          <button
            className="mb-4 flex min-h-12 w-full items-center gap-3 rounded-xl border bg-[#E6FBFE] px-4 text-base font-semibold text-[#075E6E] hover:underline"
            onClick={() => {
              go("Ayuda")
              window.scrollTo(0, 0)
            }}
          >
            <CircleHelp aria-hidden /> Guía rápida <span className="ml-auto">5 min</span>
          </button>
        )}
        {step && <Tour key={step} step={step} owner={owner} move={move} />}
        {owner && !src.demo && page === "Inicio" && (
          <>
            <WatchCounts key={p.id} property={p.id} epoch={epoch} />
            <SetupList p={p.id} slug={p.slug} epoch={epoch} open={setup} />
          </>
        )}
        {error && !editor && !selected && (
          <div
            role="alert"
            className="mb-4 rounded-lg border bg-white p-4 text-sm text-destructive"
          >
            {error}{" "}
            <button
              className="underline"
              onClick={() => {
                showError("")
                refresh()
              }}
            >
              Actualizar
            </button>
          </div>
        )}
        {!data && !cleaner && !error && <p>Cargando…</p>}
        {data && page === "Calendario" && (
          <Timeline
            data={data}
            save={save}
            today={today}
            onDay={onDay}
            edit={edit}
            open={open}
            price={(type, date, rate) => {
              showError("")
              setEditor({ kind: "price", type, date, rate })
            }}
            block={(block) => setEditor({ kind: "block", block })}
            owner={owner}
            busy={busy}
          />
        )}
        {page === "Limpieza" && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {clean.map((u) => (
              <article className="rounded-lg border bg-white p-5" key={u.unit_id}>
                <h2>{u.name}</h2>
                <p className="my-3 text-sm">
                  {u.arrival ? "Llegada hoy · " : ""}
                  {u.departure ? "Salida hoy" : ""}
                </p>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={"Estado " + u.name}
                    value={u.status}
                    disabled={busy || (!owner && !cleaner)}
                    onChange={(e) =>
                      save({
                        action: "clean",
                        unit: u.unit_id,
                        status: e.target.value,
                        notes: u.notes ?? "",
                      })
                    }
                  >
                    {Object.entries(cleaningStates).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                  <Help topic="cleaning.status" />
                </div>
                {u.notes}
              </article>
            ))}
          </div>
        )}
        {data && ["Inicio", "Reservas", "Clientes", "Métricas"].includes(page) && (
          <Reports
            p={p.id}
            page={page}
            today={today}
            units={data.units}
            open={open}
            epoch={epoch}
            refresh={refresh}
            clean={() => go("Limpieza")}
            email={email}
          />
        )}
        {(page === "Grupos" || (page === "Inicio" && owner)) && (
          <Operations p={p.id} page={page} epoch={epoch} />
        )}
        {page === "Grupos" && (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              Estadías del {dateLabel(start)} al {dateLabel(shift(end, -1))}
            </p>
            <div className="divide-y rounded-lg border bg-white">
              {(page === "Grupos"
                ? list.filter((b) => all.filter((x) => x.id === b.id).length > 1)
                : list
              ).map((b) => (
                <button
                  key={b.id}
                  className="flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left text-sm hover:bg-secondary"
                  onClick={() => open(b.id)}
                >
                  <strong>{b.name}</strong>
                  <span>
                    {dateLabel(b.start)} — {dateLabel(b.end)}
                  </span>
                  <span>{states[b.status]}</span>
                  {b.code}
                </button>
              ))}
              {!list.length && <p className="p-4">Sin reservas en el período.</p>}
            </div>
          </>
        )}
        {page === "Ayuda" && <Guia property={p} whatsapp={whatsapp} setup={setup} />}
        {owner && (page === "Fotos" || page === "Ubicación") && (
          <Settings
            key={p.id + page}
            p={p.id}
            refresh={refresh}
            standalone={page === "Fotos" ? "photos" : "location"}
          />
        )}
        {page === "Diseño" && owner && <Plan key={p.id} p={p.id} design />}
        {page === "Plan" && owner && <Plan p={p.id} />}
        {page === "Reseñas" && owner && <ReviewsPanel p={p.id} />}
        {page === "Ofertas" && owner && !src.demo && <Offers key={p.id} p={p.id} />}
        {page === "Ajustes" && owner && (
          <>
            <a className="mb-4 block underline" href={"/panel/comunicaciones?p=" + p.id}>
              Mercado Pago y plantillas
            </a>
            <Settings key={tab} initialTab={tab} p={p.id} refresh={refresh} />
          </>
        )}
        {page === "Experiencias" && <Operations p={p.id} page={page} epoch={epoch} />}
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t bg-white px-1 py-3 text-[11px] lg:hidden">
        {!cleaner && (
          <>
            <button
              aria-current={page === "Calendario" ? "page" : undefined}
              onClick={() => go("Calendario")}
            >
              <CalendarDays />
              Calendario
            </button>
            <button
              aria-current={page === "Reservas" ? "page" : undefined}
              onClick={() => go("Reservas")}
            >
              <CalendarCheck />
              Reservas
            </button>
            <button
              onClick={add}
              disabled={!data?.units.length}
              className="font-semibold text-link"
              aria-label="Nueva reserva"
            >
              <Plus />
              Nueva
            </button>
          </>
        )}
        <button
          aria-current={page === "Limpieza" ? "page" : undefined}
          onClick={() => go("Limpieza")}
        >
          <Brush />
          Limpieza
        </button>
        {!cleaner && (
          <button
            aria-current={
              ["Calendario", "Reservas", "Limpieza"].includes(page) ? undefined : "page"
            }
            onClick={() => setMore(true)}
          >
            <Ellipsis />
            Más
          </button>
        )}
      </nav>
      {more && (
        <Dialog title="Más" close={() => setMore(false)} error="">
          <div className="p-5">{menu}</div>
        </Dialog>
      )}
      {data && editor && (
        <EditorModal
          propertyId={src.demo ? undefined : p.id}
          error={error}
          data={data}
          save={save}
          close={close}
          editor={editor}
          busy={busy}
        />
      )}
      {data &&
        selected &&
        (detail?.id === selected ? (
          <BookingModal
            key={selected}
            property={p.name}
            propertyId={src.demo ? "" : p.id}
            owner={owner}
            booking={detail}
            data={data}
            save={save}
            close={close}
            busy={busy}
            error={error}
          />
        ) : (
          <Dialog title="Reserva" close={close} error={error}>
            <p className="p-5">Cargando la ficha…</p>
          </Dialog>
        ))}
    </div>
  )
}
