// Modo de prueba: datos inventados en memoria, sin tocar la base. Sirve para mostrar la
// app sin cuenta (también lo usa quien la revisa en Google Play).
import { demoData, type DemoInput } from "@lib/demo-panel"
import { shift, type Bar, type Command } from "@lib/panel"
import { localDate } from "@lib/dates"
import type { Api } from "./api"

const id = "demo"
function build() {
  const input: DemoInput = {
    token: "app-demo",
    today: localDate(new Date()),
    property: {
      id,
      name: "Cabañas del Arroyo",
      slug: "cabanas-del-arroyo",
      location: "Villa General Belgrano",
      check_in: "14:00",
      check_out: "10:00",
      deposit_percent: 30,
    },
    types: [
      { id: "t1", name: "Cabaña para 4", capacity: 4, base_price: 9000000 },
      { id: "t2", name: "Departamento para 2", capacity: 2, base_price: 6000000 },
    ],
    units: [
      { id: "u1", name: "Cabaña Sauce", unit_type_id: "t1" },
      { id: "u2", name: "Cabaña Molle", unit_type_id: "t1" },
      { id: "u3", name: "Depto Río", unit_type_id: "t2" },
      { id: "u4", name: "Depto Sierra", unit_type_id: "t2" },
    ],
    templates: [],
    holidays: [],
  }
  return demoData(input)
}

export function demoApi(): Api {
  const data = build()
  let n = 0
  const bar = (booking: string) => data.calendar.bookings.find((b) => b.id === booking)!
  const detail = (booking: string) => data.details[booking]
  const busy = (unit: string, start: string, end: string, except = "") =>
    [...data.calendar.bookings, ...data.calendar.blocks].some(
      (b) =>
        b.unit === unit &&
        b.id !== except &&
        b.start < end &&
        b.end > start &&
        !("status" in b && b.status === "cancelled"),
    )
  const price = (type: string, day: string) =>
    BigInt(data.calendar.rates[type + day]?.price ?? "0")
  const prices = (type: string, start: string, end: string) => {
    const out: string[] = []
    for (let d = start; d < end; d = shift(d, 1)) out.push(String(price(type, d) || 9000000n))
    return out
  }
  const taken = "La unidad ya está ocupada en esas fechas."

  function apply(cmd: Command) {
    const s = (k: string) => String(cmd[k] ?? "")
    if (cmd.action === "clean") {
      const row = data.cleaning.find((c) => c.unit_id === s("unit"))
      if (row) Object.assign(row, { status: s("status"), notes: s("notes") })
      return ""
    }
    if (cmd.action === "block") {
      if (busy(s("unit"), s("start"), s("end"))) return taken
      data.calendar.blocks.push({
        id: "bl" + ++n,
        kind: "blocks",
        unit: s("unit"),
        start: s("start"),
        end: s("end"),
        reason: s("reason") || "Bloqueo manual",
      })
      return ""
    }
    if (cmd.action === "unblock") {
      data.calendar.blocks = data.calendar.blocks.filter((b) => b.id !== s("id"))
      return ""
    }
    if (cmd.action === "rate") {
      for (let d = s("start"); d <= s("end"); d = shift(d, 1))
        data.calendar.rates[s("type") + d] = {
          price: String(Math.round(Number(cmd.price) * 100)),
          min: Number(cmd.min),
          closed: false,
          noArrival: false,
          noDeparture: false,
        }
      return ""
    }
    if (cmd.action === "create") {
      const unit = data.calendar.units.find((u) => u.id === s("unit"))!
      if (busy(unit.id, s("start"), s("end"))) return taken
      const booking = "new" + ++n
      const list = prices(unit.type, s("start"), s("end"))
      const total = list.reduce((a, v) => a + BigInt(v), 0n)
      const deposit = (total * 30n) / 100n
      const row: Bar = {
        id: booking,
        version: booking,
        unit: unit.id,
        start: s("start"),
        end: s("end"),
        name: s("name"),
        code: "NQ" + (5000 + n),
        channel: s("channel") || "direct",
        status: "confirmed",
        depositPaid: false,
        due: true,
        checked: false,
        total: String(total),
      }
      data.calendar.bookings.push(row)
      data.details[booking] = {
        ...Object.values(data.details)[0],
        ...row,
        origin: "manual",
        email: s("email") || null,
        whatsapp: s("phone") || null,
        dni: null,
        guestNotes: null,
        stays: 1,
        notes: s("notes") || null,
        adults: Number(cmd.adults),
        children: Number(cmd.children),
        babies: Number(cmd.babies),
        pets: Number(cmd.pets),
        deposit: String(deposit),
        paid: "0",
        balance: String(total),
        units: [{ id: unit.id, name: unit.name, prices: list }],
        payments: [],
        history: [],
        created: new Date().toISOString(),
      }
      data.report.rows.unshift({
        ...data.report.rows[0],
        ...row,
        guest: "g-" + booking,
        email: s("email") || null,
        phone: s("phone") || null,
        people: Number(cmd.adults) + Number(cmd.children),
        verify: false,
        checkin: false,
        paid: "0",
        units: [{ id: unit.id, prices: list }],
        created: new Date().toISOString(),
      })
      return ""
    }
    const d = detail(s("id"))
    const b = bar(s("id"))
    const report = data.report.rows.find((r) => r.id === s("id"))
    const status = (value: string) => {
      d.status = b.status = value
      if (report) report.status = value
    }
    if (cmd.action === "checkin") status("in_house")
    if (cmd.action === "checkout") status("completed")
    if (cmd.action === "cancel") status("cancelled")
    if (cmd.action === "notes") d.notes = s("notes")
    if (cmd.action === "balance") d.balance = String(Math.round(Number(cmd.amount) * 100))
    if (cmd.action === "move") {
      if (busy(s("unit"), s("start"), s("end"), b.id)) return taken
      const unit = data.calendar.units.find((u) => u.id === s("unit"))!
      Object.assign(b, { unit: unit.id, start: s("start"), end: s("end") })
      Object.assign(d, { start: s("start"), end: s("end") })
      d.units = [{ id: unit.id, name: unit.name, prices: prices(unit.type, b.start, b.end) }]
    }
    if (cmd.action === "payment") {
      const pending = d.payments.find((p) => p.id === s("payment"))
      const amount = pending ? pending.amount : String(Math.round(Number(cmd.amount) * 100))
      if (BigInt(d.paid) + BigInt(amount) > BigInt(d.total)) return "El pago supera el total."
      if (pending) pending.status = "paid"
      else
        d.payments.push({
          id: "p" + ++n,
          amount,
          method: s("method"),
          status: "paid",
          date: new Date().toISOString(),
        })
      d.paid = String(BigInt(d.paid) + BigInt(amount))
      d.balance = String(BigInt(d.total) - BigInt(d.paid))
      b.depositPaid = BigInt(d.paid) >= BigInt(d.deposit)
      if (report) report.paid = d.paid
    }
    return ""
  }

  const copy = <T>(v: T) => JSON.parse(JSON.stringify(v)) as T
  const readonly = "En el modo de prueba este cambio no se guarda."
  return {
    demo: true,
    async groups() {
      return [
        {
          id: "g1",
          contact: "Grupo de ejemplo",
          arrival: shift(localDate(new Date()), 20),
          departure: shift(localDate(new Date()), 23),
          people: 14,
          units: 4,
          spaces: "Quincho",
          meals: "Desayuno",
          status: "requested",
          total: null,
        },
      ]
    },
    async offer() {
      return "En el modo de prueba no se envían presupuestos."
    },
    async slots() {
      return [
        {
          id: "s1",
          name: "Cabalgata",
          starts: shift(localDate(new Date()), 2) + "T13:00:00Z",
          capacity: 8,
          occupied: 3,
          people: ["Familia de ejemplo × 3"],
        },
      ]
    },
    async alerts() {
      return [
        {
          day: shift(localDate(new Date()), 12),
          title: "Fin de semana largo · Cabaña para 4",
          type: "t1",
          price: 103500,
        },
      ]
    },
    async saveGuestData() {
      return "En el modo de prueba estos datos no se guardan."
    },
    async askGuestData() {
      return ""
    },
    properties: async () => [
      { id, name: "Cabañas del Arroyo", slug: "cabanas-del-arroyo", role: "owner" },
    ],
    calendar: async () => copy(data.calendar),
    booking: async (_p, booking) => copy(detail(booking)),
    async quote(_p, s) {
      const list = prices(s.type, s.start, s.end)
      const total = list.reduce((a, v) => a + BigInt(v), 0n)
      return {
        nights: list.length,
        total: String(total),
        deposit: String((total * 30n) / 100n),
      }
    },
    apply: async (_p, cmd) => apply(cmd),
    cleaning: async () => copy(data.cleaning),
    report: async () => copy(data.report),
    guests: async () =>
      copy(
        Array.from(
          new Map(
            data.report.rows.map((r) => [
              r.guest,
              {
                guest: r.guest,
                name: r.name,
                phone: r.phone,
                email: r.email,
                notes: null,
                preferences: null,
              },
            ]),
          ).values(),
        ),
      ),
    saveGuest: async () => readonly,
    settings: async () => copy(data.settings),
    saveSetting: async () => readonly,
    uploadPhoto: async () => null,
    plan: async () => ({
      pro: true,
      contracted: false,
      trial: true,
      until: shift(localDate(new Date()), 20),
      founder: null,
      founderUntil: null,
      monthly: null,
      template: "clasica" as never,
      slug: "cabanas-del-arroyo",
      upgrade: null,
      mercadoPago: false,
      units: data.calendar.units.map((u) => ({ id: u.id, name: u.name, token: "demo" })),
      feeds: [],
    }),
    planSet: async () => readonly,
    reviews: async () => ({
      pro: true,
      place: null,
      placeName: null,
      reviewUrl: null,
      average: 5,
      items: [
        {
          id: "r1",
          author: "Lucía",
          rating: 5,
          body: "Hermoso lugar, muy tranquilo. Volveríamos.",
          reply: null,
          stay: shift(localDate(new Date()), -12),
          created: shift(localDate(new Date()), -8),
        },
      ],
    }),
    reply: async () => readonly,
  }
}
