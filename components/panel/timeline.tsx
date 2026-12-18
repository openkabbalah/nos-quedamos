import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Flag,
  Globe,
  House,
  Link2,
  Moon,
  Plus,
} from "lucide-react"
import {
  active,
  channels,
  dateLabel,
  money,
  offset,
  shift,
  states,
  type Bar,
  type Block,
  type CalendarData,
  type Rate,
  type Save,
} from "@/lib/panel"

import { IcalBar } from "./ical-detail"

const width = 108
const center = 36525
const label = "sticky left-0 z-20 flex h-full items-center border-r px-3 font-medium"
const cell = "absolute top-0 grid h-full place-content-center border-r text-center"
type Drag = {
  bar: Bar
  mode: "move" | "start" | "end"
  x: number
  y: number
  dx: number
  dy: number
  unit: string
}
type Props = {
  data: CalendarData
  review?: { unit: string; day: string }
  today: string
  owner: boolean
  busy: boolean
  save: Save
  onDay: (day: string) => void
  edit: (unit: string, date: string) => void
  price: (type: string, date: string, rate: Rate) => void
  open: (id: string) => void
  block: (block: Block) => void
}

export function Timeline({
  data,
  today,
  review,
  owner,
  busy,
  save,
  onDay,
  edit,
  price,
  open,
  block,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [size, resize] = useState(1000)
  const initialScroll = (center + offset(today, review?.day ?? today)) * width
  const [scroll, setScroll] = useState(initialScroll)
  const [drag, setDrag] = useState<Drag>()
  const pan = useRef<{ x: number; left: number; moving: boolean } | null>(null)
  const fixed = size < 600 ? 94 : 148
  const index = Math.floor(scroll / width) - center
  const first = shift(today, index)
  const days = Array.from({ length: Math.ceil(size / width) + 5 }, (_, i) => {
    const pos = index - 2 + i
    const day = shift(today, pos)
    const holiday = data.holidays[day]
    const weekend = [0, 6].includes(new Date(day).getUTCDay())
    const tint =
      day === today ? "bg-secondary" : holiday ? "bg-holiday" : weekend ? "bg-weekend" : ""
    return { day, tint, holiday, style: { left: fixed + (pos + center) * width, width } }
  })
  const left = (day: string) => fixed + (center + offset(today, day)) * width
  const visible = (b: { start: string; end: string }) =>
    b.start <= days.at(-1)!.day && b.end > days[0].day
  const jump = (date: string) => {
    if (wrap.current && date) wrap.current.scrollLeft = left(date) - fixed
  }
  useLayoutEffect(() => {
    const el = wrap.current!
    el.scrollLeft = initialScroll
    if (review) {
      const row = Array.from(el.querySelectorAll<HTMLElement>("[data-row]")).find(
        (item) => item.dataset.row === review.unit,
      )
      if (row) {
        el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - 110
        row.focus({ preventScroll: true })
      }
    }
    const observer = new ResizeObserver(() => resize(el.clientWidth))
    observer.observe(el)
    function wheel(e: WheelEvent) {
      if (
        e.ctrlKey ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
        (el.scrollHeight > el.clientHeight && !e.shiftKey)
      )
        return
      el.scrollLeft += e.deltaY
      e.preventDefault()
    }
    el.addEventListener("wheel", wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener("wheel", wheel)
    }
  }, [initialScroll, review])
  useEffect(() => {
    onDay(first)
  }, [onDay, first])
  function start(e: PointerEvent<HTMLButtonElement>, bar: Bar) {
    e.stopPropagation()
    if (busy) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const mode = (e.target as HTMLElement).closest("[data-edge]")?.getAttribute("data-edge")
    setDrag({
      bar,
      mode: mode === "start" || mode === "end" ? mode : "move",
      x: e.clientX,
      y: e.clientY,
      dx: 0,
      dy: 0,
      unit: bar.unit,
    })
  }
  function move(e: PointerEvent) {
    if (!drag) return
    const dx = Math.round((e.clientX - drag.x) / width) * width
    const row = Array.from(wrap.current!.querySelectorAll<HTMLElement>("[data-row]")).find(
      (el) => {
        const rect = el.getBoundingClientRect()
        return e.clientY >= rect.top && e.clientY < rect.bottom
      },
    )
    const origin = (e.currentTarget as HTMLElement).closest("[data-row]")!
    const vertical = drag.mode === "move" && row
    setDrag({
      ...drag,
      dx,
      unit: vertical ? row.dataset.row! : drag.bar.unit,
      dy: vertical ? row.getBoundingClientRect().top - origin.getBoundingClientRect().top : 0,
    })
  }
  function drop() {
    if (!drag) return
    setDrag(undefined)
    const { bar, mode, dx, unit } = drag
    if (!dx && unit === bar.unit) return open(bar.id)
    const start = shift(bar.start, mode === "end" ? 0 : dx / width)
    const end = shift(bar.end, mode === "start" ? 0 : dx / width)
    if (start >= end) return
    void save({
      action: "move",
      id: bar.id,
      version: bar.version,
      fromUnit: bar.unit,
      unit,
      start,
      end,
    })
  }
  const bars = data.bookings.filter((b) => visible(b) && active(b))
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          className="control"
          aria-label="Día anterior"
          onClick={() => jump(shift(first, -1))}
        >
          <ChevronLeft size={17} />
        </button>
        <button className="control" onClick={() => jump(today)}>
          Hoy
        </button>
        <button
          className="control"
          aria-label="Día siguiente"
          onClick={() => jump(shift(first, 1))}
        >
          <ChevronRight size={17} />
        </button>
        <label className="relative ml-1 flex items-center gap-2 text-base font-semibold">
          <span className="first-letter:uppercase">
            {dateLabel(first, { month: "long", year: "numeric" })}
          </span>
          <ChevronRight className="rotate-90" size={16} />
          <input
            type="month"
            aria-label="Saltar al mes"
            className="absolute inset-0 w-full cursor-pointer opacity-0"
            value={first.slice(0, 7)}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              if (e.target.value) jump(e.target.value + "-01")
            }}
          />
        </label>
      </div>
      <div className="relative">
        <div
          ref={wrap}
          data-testid="timeline"
          className="max-h-[70dvh] select-none overflow-auto overscroll-contain rounded-lg border bg-white shadow-sm"
          onScroll={(e) => setScroll(e.currentTarget.scrollLeft)}
          onPointerDown={(e) => {
            if (e.pointerType === "mouse" && e.button === 0)
              pan.current = { x: e.clientX, left: e.currentTarget.scrollLeft, moving: false }
          }}
          onPointerMove={(e) => {
            const p = pan.current
            if (!p || !e.buttons) return
            if (Math.abs(e.clientX - p.x) > 4) {
              p.moving = true
              e.currentTarget.setPointerCapture(e.pointerId)
              e.currentTarget.scrollLeft = p.left + p.x - e.clientX
            }
          }}
          onPointerUp={() => {
            pan.current = null
          }}
          onPointerCancel={() => {
            pan.current = null
          }}
        >
          <div style={{ width: fixed + width * center * 2 }}>
            <div className="sticky top-0 z-30 h-20 border-b bg-white">
              <div className={label + " bg-white text-sm"} style={{ width: fixed }}>
                Unidades
              </div>
              {days.map(({ day, tint, style, holiday }) => (
                <div key={day} style={style} className={cell + " " + tint} title={holiday}>
                  <span className="text-xs capitalize text-muted-foreground">
                    {dateLabel(day, { weekday: "short" })}
                  </span>
                  <strong
                    className={
                      "mx-auto mt-1 grid size-8 place-items-center rounded-full " +
                      (day === today ? "bg-primary text-primary-foreground" : "")
                    }
                  >
                    {Number(day.slice(-2))}
                  </strong>
                  {holiday && (
                    <span className="flex max-w-24 items-center gap-1 truncate text-[10px] text-holiday-ink">
                      <Flag size={10} />
                      {holiday}
                    </span>
                  )}
                </div>
              ))}
            </div>
            {data.types.map((type) => (
              <section key={type.id}>
                <div className="relative h-16 border-b bg-group-row">
                  <div
                    className={label + " bg-group-row text-xs text-link sm:text-sm"}
                    style={{ width: fixed }}
                  >
                    {type.name}
                  </div>
                  {days.map(({ day, style }) => {
                    const r = data.rates[type.id + day]
                    return (
                      <button
                        disabled={!owner || !r}
                        key={day}
                        style={style}
                        className={cell + " text-xs enabled:hover:bg-secondary"}
                        aria-label={"Tarifa " + type.name + " " + day}
                        onClick={() => price(type.id, day, r)}
                      >
                        <span className="font-semibold">
                          {r?.closed ? "Cerrado" : r?.price ? money(r.price) : "—"}
                        </span>
                        {r && (
                          <span className="mt-1 flex items-center justify-center gap-1 text-muted-foreground">
                            <Moon size={11} />
                            {r.min}{" "}
                            {r.noArrival
                              ? " · sin llegada"
                              : r.noDeparture
                                ? " · sin salida"
                                : ""}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
                {data.units
                  .filter((u) => u.type === type.id)
                  .map((u) => (
                    <div
                      tabIndex={review?.unit === u.id ? -1 : undefined}
                      className="relative h-16 border-b focus:ring-2 focus:ring-inset focus:ring-primary"
                      key={u.id}
                      data-row={u.id}
                    >
                      <div
                        className={label + " gap-2 bg-white text-sm"}
                        style={{ width: fixed }}
                      >
                        <span
                          className={
                            "size-2 shrink-0 rounded-full " +
                            (u.cleaning === "ready" ? "bg-confirmed" : "bg-accent")
                          }
                        />
                        {u.name}
                      </div>
                      {days.map(({ day, style, tint }) => (
                        <button
                          key={day}
                          style={style}
                          className={cell + " group enabled:hover:bg-secondary " + tint}
                          aria-label={u.name + " " + day}
                          disabled={
                            busy ||
                            u.cleaning === "out_of_service" ||
                            bars.some(
                              (b) => b.unit === u.id && b.start <= day && day < b.end,
                            ) ||
                            data.blocks.some(
                              (b) => b.unit === u.id && b.start <= day && day < b.end,
                            )
                          }
                          onClick={() => edit(u.id, day)}
                        >
                          {u.cleaning === "out_of_service" ? (
                            <span className="text-xs">Fuera de servicio</span>
                          ) : (
                            <Plus
                              size={16}
                              className="invisible text-link group-hover:visible"
                            />
                          )}
                        </button>
                      ))}
                      {data.blocks
                        .filter((b) => b.unit === u.id && visible(b))
                        .map((b) => (
                          <button
                            key={b.id}
                            className="absolute top-2 h-12 overflow-hidden rounded-lg text-left text-xs"
                            disabled={b.kind === "holds"}
                            style={{
                              left: left(b.start) + 3,
                              width: offset(b.start, b.end) * width - 6,
                            }}
                            onClick={() => block(b)}
                          >
                            {b.ical ? (
                              <IcalBar detail={b.ical} />
                            ) : (
                              <span className="flex h-full items-center rounded-lg border border-dashed border-block-line bg-blocked px-3">
                                <span className="truncate">{b.reason}</span>
                              </span>
                            )}
                          </button>
                        ))}
                      {bars
                        .filter((b) => b.unit === u.id)
                        .map((b) => {
                          const moving =
                            drag?.bar.id === b.id && drag.bar.unit === b.unit
                              ? drag
                              : undefined
                          const dx = moving?.dx ?? 0
                          const Channel =
                            b.channel === "booking"
                              ? Globe
                              : b.channel === "airbnb"
                                ? Link2
                                : House
                          const color =
                            b.status === "pending"
                              ? "bg-awaiting text-awaiting-ink"
                              : b.status === "in_house"
                                ? "bg-primary text-primary-foreground"
                                : "bg-booked text-booked-ink"
                          return (
                            <button
                              key={b.id}
                              aria-label={"Reserva " + b.name + " " + u.name}
                              title={
                                b.name +
                                " · " +
                                states[b.status] +
                                " · " +
                                (channels[b.channel] ?? b.channel)
                              }
                              className={
                                "absolute top-2 h-12 touch-none overflow-hidden rounded-xl text-left " +
                                color +
                                (moving ? " z-10 cursor-grabbing shadow-md" : " cursor-grab")
                              }
                              style={{
                                left: left(b.start) + 3 + (moving?.mode === "end" ? 0 : dx),
                                width: Math.max(
                                  40,
                                  offset(b.start, b.end) * width -
                                    6 +
                                    (moving?.mode === "end"
                                      ? dx
                                      : moving?.mode === "start"
                                        ? -dx
                                        : 0),
                                ),
                                transform: "translateY(" + (moving?.dy ?? 0) + "px)",
                              }}
                              onPointerDown={(e) => start(e, b)}
                              onPointerMove={move}
                              onPointerUp={drop}
                              onPointerCancel={() => setDrag(undefined)}
                              onClick={(e) => {
                                if (e.detail === 0) open(b.id)
                              }}
                            >
                              <span
                                className="sticky flex w-fit max-w-full items-center gap-2 px-4 text-xs font-semibold"
                                style={{ left: fixed }}
                              >
                                <Channel size={15} className="shrink-0" />
                                <span className="truncate">{b.name}</span>
                              </span>
                              <span
                                className="sticky mt-1 flex w-fit gap-1 px-4"
                                style={{ left: fixed }}
                              >
                                {b.depositPaid && (
                                  <span
                                    title="Seña pagada"
                                    className="size-2 rounded-full bg-paid-dot"
                                  />
                                )}
                                {b.due && (
                                  <span
                                    title="Saldo pendiente"
                                    className="size-2 rounded-full bg-due-dot"
                                  />
                                )}
                                {b.checked && (
                                  <span
                                    title="Check-in hecho"
                                    className="size-2 rounded-full bg-arrival-dot"
                                  />
                                )}
                              </span>
                              {(["start", "end"] as const).map((edge) => (
                                <span
                                  key={edge}
                                  data-edge={edge}
                                  className={
                                    "absolute top-0 grid h-full w-3 cursor-ew-resize place-items-center " +
                                    (edge === "start" ? "left-0" : "right-0")
                                  }
                                >
                                  <span className="h-5 border-l-2 border-current opacity-30" />
                                </span>
                              ))}
                            </button>
                          )
                        })}
                    </div>
                  ))}
              </section>
            ))}
          </div>
        </div>
        {Math.abs(index) > 1 && (
          <button
            className="control absolute right-4 bottom-5 z-30 shadow-md"
            onClick={() => jump(today)}
          >
            <ArrowLeft size={16} />
            Hoy
          </button>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[
          ["bg-paid-dot", "Seña pagada"],
          ["bg-due-dot", "Saldo pendiente"],
          ["bg-arrival-dot", "Check-in hecho"],
        ].map(([color, name]) => (
          <span key={name} className="flex items-center gap-2">
            <span className={"size-2 rounded-full " + color} />
            {name}
          </span>
        ))}
      </div>
    </>
  )
}
