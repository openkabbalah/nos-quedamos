import { offset, shift, type Stay, type Unit } from "./panel"
import { localDate } from "./dates"
export type Reservation = {
  id: string
  code: string
  start: string
  end: string
  created: string
  status: string
  channel: string
  guest: string
  name: string
  email: string | null
  phone: string | null
  pets: number
  people: number
  notes: string | null
  preferences: string | null
  coupon: string | null
  verify: boolean
  checkin: boolean
  total: string
  discount: string
  paid: string
  units: { id: string; prices: string[] }[]
  messages: { channel: string; body: string; sent_at: string }[]
}
export type Guest = Pick<
  Reservation,
  "guest" | "name" | "phone" | "email" | "notes" | "preferences"
> & {
  dni?: string | null
  passport?: string | null
  country?: string | null
  province?: string | null
  city?: string | null
  address?: string | null
}
export type Report = {
  guests?: Guest[]
  rows: Reservation[]
  holds: number
  holidays: string[]
  blocks: Stay[]
}
export function csv(rows: string[][]) {
  return rows
    .map((row) =>
      row
        .map((s) => '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"')
        .join(";"),
    )
    .join("\r\n")
}
export function download(name: string, rows: string[][]) {
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csv(rows)], { type: "text/csv;charset=utf-8" }),
  )
  const link = document.createElement("a")
  link.href = url
  link.download = name + ".csv"
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function previous(d: string) {
  const result = String(Number(d.slice(0, 4)) - 1) + d.slice(4)
  return result.endsWith("02-29") ? result.slice(0, 8) + "28" : result
}
export const sold = (b: Reservation) =>
  ["confirmed", "in_house", "completed"].includes(b.status)
export function clients(rows: Reservation[], guests: Guest[] = []) {
  const groups = new Map<string, Reservation[]>()
  for (const b of rows) {
    const key = b.email?.trim().toLowerCase() || b.phone?.replace(/\D/g, "") || b.guest
    const group = groups.get(key) ?? []
    group.push(b)
    groups.set(key, group)
  }
  const directory = new Map(guests.map((g) => [g.guest, g]))
  const result = Array.from(groups.values(), (bookings) => {
    const stays = bookings.filter((b) => ["completed", "in_house"].includes(b.status))
    return {
      bookings,
      contact: directory.get(bookings[0].guest) ?? (bookings[0] as Guest),
      stays: stays.length,
      spent: stays.reduce((sum, b) => sum + BigInt(b.total), 0n),
    }
  })
  const booked = new Set(rows.map((b) => b.guest))
  for (const contact of guests)
    if (!booked.has(contact.guest)) result.push({ contact, bookings: [], stays: 0, spent: 0n })
  return result
}
export function metrics(report: Report, units: Unit[], start: string, end: string, unit = "") {
  const inventory = units.filter((u) => !unit || u.id === unit)
  const days = offset(start, end) + 1
  let available = days * inventory.length
  for (const b of report.blocks)
    if (inventory.some((u) => u.id === b.unit))
      available -= Math.max(
        0,
        Math.min(days, offset(start, b.end)) - Math.max(0, offset(start, b.start)),
      )
  let nights = 0,
    bookings = 0,
    lead = 0,
    length = 0,
    revenue = 0n,
    lodging = 0n
  const channels = new Map<string, number>(),
    coupons = new Map<string, number>()
  for (const b of report.rows) {
    if (
      !sold(b) ||
      b.end <= start ||
      b.start > end ||
      !b.units.some((u) => !unit || u.id === unit)
    )
      continue
    bookings++
    length += offset(b.start, b.end)
    lead += Math.max(0, offset(localDate(new Date(b.created)), b.start))
    channels.set(b.channel, (channels.get(b.channel) ?? 0) + 1)
    if (b.coupon) coupons.set(b.coupon, (coupons.get(b.coupon) ?? 0) + 1)
    // Repartir los centavos por diferencias acumuladas conserva los totales al dividir períodos.
    const gross = b.units.flatMap((u) => u.prices).reduce((s, v) => s + BigInt(v), 0n)
    const weight = gross || BigInt(b.units.length * offset(b.start, b.end))
    let sum = 0n
    for (const u of b.units)
      for (const [i, v] of u.prices.entries()) {
        const prev = sum
        sum += gross ? BigInt(v) : 1n
        const day = shift(b.start, i)
        if ((unit && u.id !== unit) || day < start || day > end) continue
        const part = (amount: bigint) => (amount * sum) / weight - (amount * prev) / weight
        nights++
        revenue += part(BigInt(b.total))
        lodging += part(gross - BigInt(b.discount))
      }
  }
  return {
    nights,
    available,
    revenue,
    occupancy: available ? (100 * nights) / available : 0,
    adr: nights ? lodging / BigInt(nights) : 0n,
    revpar: available ? lodging / BigInt(available) : 0n,
    lead: bookings ? lead / bookings : 0,
    length: bookings ? length / bookings : 0,
    channels,
    coupons,
    bookings,
  }
}
