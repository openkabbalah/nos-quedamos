import { pesos } from "./money"
import { timeZone } from "./dates"

export type Property = {
  id: string
  name: string
  slug: string
  role: "owner" | "reception" | "housekeeping"
}
export type Unit = { id: string; type: string; name: string; cleaning: string }
export type Rate = {
  price: string | null
  min: number
  closed: boolean
  noArrival: boolean
  noDeparture: boolean
}
export type Stay = { unit: string; start: string; end: string }
export type Block = Stay & { id: string; kind: "blocks" | "holds"; reason: string }
export type Bar = Stay & {
  id: string
  version: string
  name: string
  code: string
  channel: string
  status: string
  depositPaid: boolean
  due: boolean
  checked: boolean
  total: string
}
export type CalendarData = {
  units: Unit[]
  types: { id: string; name: string; capacity: number }[]
  rates: Record<string, Rate>
  holidays: Record<string, string>
  blocks: Block[]
  bookings: Bar[]
}
export type CleaningRow = {
  unit_id: string
  name: string
  status: string
  notes: string
  arrival: boolean
  departure: boolean
}
export type Detail = Pick<
  Bar,
  "id" | "name" | "version" | "start" | "end" | "code" | "status" | "total" | "channel"
> & {
  origin: string
  email: string | null
  whatsapp: string | null
  dni: string | null
  guestNotes: string | null
  stays: number
  arrival: string
  departure: string
  created: string
  notes: string | null
  adults: number
  children: number
  babies: number
  pets: number
  deposit: string
  paid: string
  discount: string
  balance: string
  units: { id: string; name: string; prices: string[] }[]
  extras: { name: string; price: string; quantity: number; at: string | null }[]
  payments: { id: string; amount: string; method: string; status: string; date: string }[]
  checkin: { arrival: string; accepted: boolean; plate: string } | null
  variables: Record<string, string | null>
  messages: { channel: string; event: string; status: string; body: string; at: string }[]
  templates: { event: string; body: string }[]
  history: {
    action: string
    at: string
    actor: string | null
    entity: string
    before: string | null
    after: string | null
    description: string | null
  }[]
}
export type Command = { action: string; [key: string]: string | number }
export type Save = (cmd: Command, keepOpen?: boolean) => Promise<boolean>
export const states: Record<string, string> = {
  confirmed: "Confirmada",
  pending: "Pendiente",
  in_house: "En casa",
  completed: "Finalizada",
  cancelled: "Cancelada",
}
export const channels: Record<string, string> = {
  direct: "Directa",
  booking: "Booking",
  airbnb: "Airbnb",
}
export const cleaningStates: Record<string, string> = {
  ready: "Lista",
  dirty: "Sucia",
  cleaning: "En limpieza",
  out_of_service: "Fuera de servicio",
}
export const active = (b: { status: string }) =>
  ["pending", "confirmed", "in_house"].includes(b.status)
export const money = (value: string) => pesos(BigInt(value))
export const decimal = (value: string) =>
  String(BigInt(value) / 100n) + "." + String(BigInt(value) % 100n).padStart(2, "0")
export const shift = (day: string, n: number) =>
  new Date(Date.parse(day) + 86400000 * n).toISOString().slice(0, 10)
export const offset = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86400000
export function dateLabel(
  iso: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
) {
  return new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso).toLocaleString("es-AR", {
    ...options,
    timeZone,
  })
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(Array.from(new FormData(form), ([k, v]) => [k, String(v)]))
}

export const when = (date: string) =>
  dateLabel(date, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
export const paymentMethods: Record<string, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
}

export const paymentLabel = (method: string) =>
  method === "mercadopago" ? "Mercado Pago" : (paymentMethods[method] ?? method)
export const paymentState = (status: string) =>
  status === "refund_pending"
    ? "Devolución pendiente"
    : status === "pending"
      ? "Pendiente"
      : "Acreditado"
