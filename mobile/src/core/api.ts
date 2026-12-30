// Único punto de acceso a datos. La app llama a las mismas funciones de la base que el
// panel web, con la sesión del usuario: los permisos los sigue validando Supabase.
import type { CalendarData, CleaningRow, Command, Detail, Property } from "@lib/panel"
import type { Contact } from "@lib/guests"
import type { Guest, Report } from "@lib/reports"
import type { SettingsData } from "@lib/settings"
import type { PlanData, ReviewsData } from "@lib/plan"
import { supabase } from "./supabase"

export type Stay = {
  type: string
  start: string
  end: string
  adults: number
  children: number
  babies: number
  pets: number
}
export type Quote = { nights: number; total: string; deposit: string } | null

export type Api = {
  demo: boolean
  properties(): Promise<Property[]>
  calendar(p: string, d1: string, d2: string): Promise<CalendarData>
  booking(p: string, id: string): Promise<Detail>
  quote(p: string, s: Stay): Promise<Quote>
  // Devuelve el texto del problema, o "" si guardó.
  apply(p: string, cmd: Command): Promise<string>
  cleaning(p: string): Promise<CleaningRow[]>
  report(p: string): Promise<Report>
  guests(p: string): Promise<Guest[]>
  saveGuest(p: string, data: Contact, editing: string | null): Promise<string>
  settings(p: string): Promise<SettingsData>
  saveSetting(
    p: string,
    section: string,
    item: string | null,
    fields: Record<string, unknown>,
    removing?: boolean,
  ): Promise<string>
  uploadPhoto(p: string, uri: string, mime: string): Promise<string | null>
  plan(p: string): Promise<PlanData>
  planSet(
    p: string,
    op: "feed_add" | "feed_remove",
    payload: Record<string, string>,
  ): Promise<string>
  reviews(p: string): Promise<ReviewsData>
  reply(p: string, review: string, reply: string): Promise<string>
}

const messages: Record<string, string> = {
  "23P01": "La unidad ya está ocupada en esas fechas. Elegí otra unidad o cambiá las fechas.",
  "23505": "Ese nombre, código o enlace ya existe.",
  "23503": "Hay datos vinculados. Revisá las reservas y unidades asociadas.",
  "42501": "Tu rol o tu plan no permiten esta operación.",
  P0401: "Revisá la disponibilidad, las tarifas, la estadía mínima y la capacidad.",
  P0402: "La unidad no tiene capacidad suficiente.",
  P0403: "Otra persona modificó la reserva. Volvé a abrirla.",
  P0404: "El pago supera el total de la reserva.",
}
const failure = (error: { code?: string } | null) =>
  error
    ? (messages[error.code ?? ""] ?? "No pudimos guardar. Revisá los datos y la conexión.")
    : ""

async function read<T>(name: string, args?: Record<string, unknown>) {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw Error("No pudimos consultar. Revisá tu conexión.")
  return data as T
}

export const live: Api = {
  demo: false,
  async properties() {
    await read("accept_team")
    return read<Property[]>("panel_properties")
  },
  calendar: (p, d1, d2) => read("panel_window", { p, d1, d2 }),
  booking: (p, booking) => read("panel_detail", { p, booking }),
  async quote(p, s) {
    const options = await read<
      { units: { typeId: string; quantity: number }[]; total: string; deposit: string }[]
    >("quote_manual", {
      p,
      d1: s.start,
      d2: s.end,
      adults: s.adults,
      kids: s.children,
      babies: s.babies,
      pets: s.pets,
    })
    const option = options.find(
      (o) => o.units.length === 1 && o.units[0].typeId === s.type && o.units[0].quantity === 1,
    )
    if (!option) return null
    const nights = (Date.parse(s.end) - Date.parse(s.start)) / 86_400_000
    return { nights, total: option.total, deposit: option.deposit }
  },
  async apply(p, cmd) {
    const { error } =
      cmd.action === "clean"
        ? await supabase.rpc("set_cleaning", {
            p,
            unit: cmd.unit,
            status: cmd.status,
            notes: cmd.notes,
          })
        : await supabase.rpc("panel_apply", { p, cmd })
    return failure(error)
  },
  cleaning: (p) => read("cleaning_board", { p }),
  report: (p) => read("panel_report", { p }),
  guests: (p) => read("panel_guests", { p }),
  async saveGuest(p, data, editing) {
    const result = await supabase.rpc("save_guests", { p, entries: [data], editing })
    if (result.error) return failure(result.error)
    return result.data?.duplicates?.length ? "Ya tenés un cliente con esos datos." : ""
  },
  settings: (p) => read("panel_settings", { p }),
  async saveSetting(p, section, item, fields, removing = false) {
    const { error } = await supabase.rpc("save_setting", {
      p,
      section,
      item,
      fields,
      removing,
    })
    return failure(error)
  },
  async uploadPhoto(p, uri, mime) {
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"
    const body = await (await fetch(uri)).arrayBuffer()
    if (!body.byteLength || body.byteLength > 5_242_880) return null
    const path = `${p}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
    const bucket = supabase.storage.from("property-photos")
    const { error } = await bucket.upload(path, body, { contentType: mime })
    return error ? null : bucket.getPublicUrl(path).data.publicUrl
  },
  plan: (p) => read("panel_plan", { p }),
  async planSet(p, op, payload) {
    const { error } = await supabase.rpc("panel_plan_set", { p, op, payload })
    if (error?.code === "23505") return "Ese calendario ya está conectado a la unidad."
    return failure(error)
  },
  reviews: (p) => read("panel_reviews", { p }),
  async reply(p, id, reply) {
    const { error } = await supabase.rpc("panel_review_set", {
      p,
      op: "reply",
      payload: { id, reply },
    })
    return failure(error)
  },
}
