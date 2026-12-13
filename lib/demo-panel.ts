import type { CalendarData, CleaningRow, Detail, Rate, Bar } from "./panel"
import type { Report, Reservation } from "./reports"
import type { SettingsData, Row } from "./settings"

// Datos de ejemplo para el panel de muestra de una demo. Se generan en memoria a partir
// del token, siempre iguales para la misma demo, y nunca se guardan en la base.

export type DemoInput = {
  token: string
  today: string
  property: Row & { id: string; name: string }
  types: { id: string; name: string; capacity: number; base_price: number | string }[]
  units: { id: string; name: string; unit_type_id: string }[]
  templates: Row[]
  holidays: { day: string; name: string; long_weekend: boolean }[]
}
export type DemoData = {
  calendar: CalendarData
  details: Record<string, Detail>
  cleaning: CleaningRow[]
  report: Report
  settings: SettingsData
}

const first = [
  "Lucía",
  "Martín",
  "Sofía",
  "Juan Pablo",
  "Valentina",
  "Diego",
  "Camila",
  "Santiago",
  "Florencia",
  "Nicolás",
  "Agustina",
  "Federico",
  "Carolina",
  "Matías",
  "Paula",
  "Gonzalo",
  "Julieta",
  "Ignacio",
  "Micaela",
  "Rodrigo",
  "Belén",
  "Tomás",
  "Romina",
  "Leandro",
]
const last = [
  "González",
  "Rodríguez",
  "Fernández",
  "López",
  "Martínez",
  "Pérez",
  "Gómez",
  "Díaz",
  "Sánchez",
  "Romero",
  "Sosa",
  "Álvarez",
  "Torres",
  "Ruiz",
  "Ramírez",
  "Flores",
  "Acosta",
  "Benítez",
  "Medina",
  "Herrera",
  "Suárez",
  "Aguirre",
  "Giménez",
  "Molina",
]

function seed(token: string) {
  let h = 2166136261
  for (const c of token) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = (h + 0x6d2b79f5) | 0
    let t = Math.imul(h ^ (h >>> 15), 1 | h)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const day = (iso: string, n: number) =>
  new Date(Date.parse(iso + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10)
const weekend = (iso: string) => [5, 6].includes(new Date(iso + "T12:00:00Z").getUTCDay())
const cents = (n: number) => String(Math.round(n))

export function demoData(input: DemoInput): DemoData {
  const random = seed(input.token)
  const pick = <T>(list: T[]) => list[Math.floor(random() * list.length)]
  const { today } = input
  const from = day(today, -75)
  const to = day(today, 120)
  const base = new Map(input.types.map((t) => [t.id, Number(t.base_price) || 8000000]))
  const capacity = new Map(input.types.map((t) => [t.id, t.capacity]))

  const rates: Record<string, Rate> = {}
  for (const t of input.types)
    for (let d = from; d < to; d = day(d, 1))
      rates[t.id + d] = {
        price: cents((base.get(t.id) ?? 0) * (weekend(d) ? 1.15 : 1)),
        min: weekend(d) ? 2 : 1,
        closed: false,
        noArrival: false,
        noDeparture: false,
      }

  const guests: { id: string; name: string; email: string; phone: string }[] = []
  const guest = () => {
    if (guests.length > 6 && random() < 0.15) return pick(guests)
    const name = pick(first) + " " + pick(last)
    const g = {
      id: "g" + guests.length,
      name,
      email:
        name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[^a-z ]/g, "")
          .replace(/ /g, ".") + "@ejemplo.com",
      phone: "+54935" + String(10000000 + Math.floor(random() * 89999999)),
    }
    guests.push(g)
    return g
  }

  const bars: Bar[] = []
  const details: Record<string, Detail> = {}
  const rows: Reservation[] = []
  const cleaning: CleaningRow[] = []
  let n = 0
  for (const u of input.units) {
    let d = day(from, Math.floor(random() * 4))
    let dirty = false
    while (d < to) {
      const nights = 2 + Math.floor(random() * (random() < 0.3 ? 6 : 3))
      const end = day(d, nights)
      const id = "demo-" + n++
      const g = guest()
      const status =
        end <= today
          ? "completed"
          : d <= today
            ? "in_house"
            : random() < 0.12
              ? "pending"
              : "confirmed"
      const channel = random() < 0.55 ? "direct" : random() < 0.65 ? "booking" : "airbnb"
      const prices: string[] = []
      for (let x = d; x < end; x = day(x, 1))
        prices.push(rates[u.unit_type_id + x]?.price ?? "0")
      const total = prices.reduce((a, b) => a + Number(b), 0)
      const deposit = Math.round((total * 0.3) / 10000) * 10000
      const paid =
        status === "completed"
          ? total
          : status === "in_house"
            ? total
            : status === "confirmed"
              ? deposit
              : 0
      const people = Math.max(
        1,
        Math.min(capacity.get(u.unit_type_id) ?? 2, 1 + Math.floor(random() * 4)),
      )
      const adults = Math.min(people, 2)
      const code = "NQ" + String(4100 + n)
      const created = day(d, -(5 + Math.floor(random() * 50))) + "T15:00:00Z"
      bars.push({
        id,
        version: id,
        unit: u.id,
        start: d,
        end,
        name: g.name,
        code,
        channel,
        status,
        depositPaid: paid >= deposit,
        due: paid < total,
        checked: ["in_house", "completed"].includes(status),
        total: cents(total),
      })
      details[id] = {
        id,
        version: id,
        name: g.name,
        code,
        status,
        channel,
        start: d,
        end,
        total: cents(total),
        origin: channel === "direct" ? "public" : channel,
        email: g.email,
        whatsapp: g.phone,
        dni: null,
        guestNotes: null,
        stays: guests.filter((x) => x.id === g.id).length,
        arrival: "14:00",
        departure: "10:00",
        created,
        notes: null,
        adults,
        children: people - adults,
        babies: 0,
        pets: 0,
        deposit: cents(deposit),
        paid: cents(paid),
        discount: "0",
        balance: cents(total - paid),
        units: [{ id: u.id, name: u.name, prices }],
        extras: [],
        payments: paid
          ? [
              {
                id: id + "-p",
                amount: cents(paid),
                method: "transfer",
                status: "paid",
                date: created,
              },
            ]
          : [],
        checkin: null,
        variables: {},
        messages: [],
        templates: [],
        history: [
          {
            action: "INSERT",
            at: created,
            actor: null,
            entity: "bookings",
            before: null,
            after: status,
            description: "Reserva creada",
          },
        ],
      }
      rows.push({
        id,
        code,
        start: d,
        end,
        created,
        status,
        channel,
        guest: g.id,
        name: g.name,
        email: g.email,
        phone: g.phone,
        pets: 0,
        people,
        notes: null,
        preferences: null,
        coupon: null,
        verify: status === "pending",
        checkin: ["in_house", "completed"].includes(status),
        total: cents(total),
        discount: "0",
        paid: cents(paid),
        units: [{ id: u.id, prices }],
        messages: [],
      })
      if (end === today) dirty = true
      d = day(end, random() < 0.35 ? 0 : 1 + Math.floor(random() * 4))
    }
    cleaning.push({
      unit_id: u.id,
      name: u.name,
      status: dirty ? "dirty" : "ready",
      notes: "",
      arrival: bars.some((b) => b.unit === u.id && b.start === today),
      departure: bars.some((b) => b.unit === u.id && b.end === today),
    })
  }

  return {
    calendar: {
      units: input.units.map((u) => ({
        id: u.id,
        type: u.unit_type_id,
        name: u.name,
        cleaning: "ready",
      })),
      types: input.types.map((t) => ({ id: t.id, name: t.name, capacity: t.capacity })),
      rates,
      holidays: Object.fromEntries(input.holidays.map((h) => [h.day, h.name])),
      blocks: [],
      bookings: bars,
    },
    details,
    cleaning,
    report: {
      rows: rows.sort((a, b) => b.created.localeCompare(a.created)),
      holds: 0,
      holidays: input.holidays
        .filter((h) => h.long_weekend && h.day >= today)
        .slice(0, 2)
        .map((h) => h.name),
      blocks: [],
    },
    settings: {
      properties: [input.property],
      unit_types: input.types.map((t) => ({ ...t })) as Row[],
      units: input.units.map((u) => ({ ...u })) as Row[],
      seasons: [],
      promotions: [],
      coupons: [],
      extras: [],
      extra_slots: [],
      message_templates: input.templates,
      team_invites: [],
      holidays: [],
      members: [
        { id: "demo-owner", email: "vos@tualojamiento.com", role: "owner", self: true },
      ],
    },
  }
}
