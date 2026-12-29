"use server"
import { coordinates } from "@/lib/property-media"
import { serverClient } from "@/lib/supabase/server"
import type { CalendarData, Detail, Command, CleaningRow } from "@/lib/panel"

async function read<T>(name: string, args: Record<string, string>) {
  const client = await serverClient()
  if (!client) throw Error("Falta la sesión")
  const { data, error } = await client.rpc(name, args)
  if (error) throw Error("No se pudo consultar el alojamiento")
  return data as T
}
export async function loadCalendar(p: string, d1: string, d2: string) {
  return read<CalendarData>("panel_window", { p, d1, d2 })
}
export async function loadBooking(p: string, booking: string) {
  return read<Detail>("panel_detail", { p, booking })
}
export async function quoteManual(
  p: string,
  s: {
    type: string
    start: string
    end: string
    adults: number
    children: number
    babies: number
    pets: number
  },
) {
  const options = await read<
    { units: { typeId: string; quantity: number }[]; total: string; deposit: string }[]
  >("quote", {
    p_property: p,
    p_check_in: s.start,
    p_check_out: s.end,
    p_adults: String(s.adults),
    p_children: String(s.children),
    p_babies: String(s.babies),
    p_pets: String(s.pets),
  })
  // La misma opción que toma panel_apply al crear: una sola unidad de ese tipo.
  const option = options.find(
    (o) => o.units.length === 1 && o.units[0].typeId === s.type && o.units[0].quantity === 1,
  )
  if (!option) return null
  const nights = (Date.parse(s.end) - Date.parse(s.start)) / 86_400_000
  return { nights, total: option.total, deposit: option.deposit }
}
export async function loadCleaning(p: string) {
  return read<CleaningRow[]>("cleaning_board", { p })
}

const messages: Record<string, string> = {
  "23P01": "La unidad ya está ocupada en esas fechas. Elegí otra unidad o cambiá las fechas.",
  "23505": "La unidad ya está asignada a esta reserva.",
  "42501": "Tu rol no permite esta operación.",
  P0401: "Revisá la disponibilidad, las tarifas, la estadía mínima y la capacidad.",
  P0402: "La unidad no tiene capacidad suficiente.",
  P0403: "Otra persona modificó la reserva. Cerrá la ficha y volvé a abrirla.",
  P0404: "El pago supera el total de la reserva.",
}
export async function apply(p: string, cmd: Command) {
  const client = await serverClient()
  if (!client) return "Iniciá sesión otra vez."
  const { error } =
    cmd.action === "clean"
      ? await client.rpc("set_cleaning", {
          p,
          unit: cmd.unit,
          status: cmd.status,
          notes: cmd.notes,
        })
      : await client.rpc("panel_apply", { p, cmd })
  return error
    ? (messages[error.code] ??
        "No pudimos guardar. Revisá los datos de la reserva y las fechas.")
    : null
}

import { backend } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
import type { Guest, Report } from "@/lib/reports"
import { validColor, validLogoURL, logoLimit } from "@/lib/design"
import type { SettingsData } from "@/lib/settings"

export async function loadGuests(p: string) {
  return read<Guest[]>("panel_guests", { p })
}
export async function loadReport(p: string, withGuests = false): Promise<Report> {
  const [report, guests] = await Promise.all([
    read<Report>("panel_report", { p }),
    withGuests ? loadGuests(p) : undefined,
  ])
  return { ...report, guests }
}
export async function loadSettings(p: string) {
  return read<SettingsData>("panel_settings", { p })
}
export async function saveSetting(
  p: string,
  section: string,
  item: string | null,
  fields: Record<string, unknown>,
  removing = false,
) {
  const client = await serverClient()
  if (!client) return "Iniciá sesión otra vez."
  if (
    section === "design" &&
    (!validColor(String(fields.brand_color)) || !validLogoURL(String(fields.logo_url ?? "")))
  )
    return "Revisá el color y el enlace del logo."
  const { error } = await client.rpc("save_setting", { p, section, item, fields, removing })
  if (error)
    return (
      (
        {
          "23505": "Ese nombre, código o enlace ya existe.",
          "23503": "Hay datos vinculados. Revisá las reservas y unidades asociadas.",
          "42501": "Tu rol no permite esta operación.",
        } as Record<string, string>
      )[error.code] ?? "No pudimos guardar. Revisá los valores, descuentos y fechas."
    )
  if (section === "team_invites" && !removing) {
    const email = String(fields.email).trim().toLowerCase()
    const redirectTo = new URL("/auth/invitacion", appUrl).href
    const auth = backend().auth
    const invite = await auth.admin.inviteUserByEmail(email, { redirectTo })
    if (invite.error) {
      const result = await auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
      })
      if (result.error)
        return "La invitación quedó pendiente. Falló el envío, volvé a intentar o revocala."
    }
  }
  return ""
}

export async function saveGuestData(p: string, booking: string, data: Record<string, string>) {
  const client = await serverClient()
  if (!client) return "Iniciá sesión otra vez."
  const { error } = await client.rpc("save_guest_data", { p, booking, data })
  if (!error) return ""
  return error.code === "22023"
    ? "Revisá el documento: el DNI lleva 7 u 8 números."
    : "No pudimos guardar los datos."
}
export async function setAskGuestData(p: string, value: boolean) {
  const client = await serverClient()
  if (!client) return "Iniciá sesión otra vez."
  const { error } = await client.rpc("set_ask_guest_data", { p, value })
  return error ? "No pudimos guardar el cambio." : ""
}

export async function uploadPhoto(p: string, file: File, logo = false) {
  const client = await serverClient()
  if (
    !client ||
    !file.size ||
    file.size > (logo ? logoLimit : 5242880) ||
    !/^[a-f0-9-]{36}$/i.test(p)
  )
    return null
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const header = String.fromCharCode(...bytes)
  const valid =
    (file.type === "image/png" && header.startsWith("\x89PNG\r\n\x1a\n")) ||
    (file.type === "image/jpeg" && header.startsWith("\xff\xd8\xff")) ||
    (file.type === "image/webp" && header.startsWith("RIFF") && header.slice(8) === "WEBP")
  const svg = logo && file.type === "image/svg+xml"
  if (svg) {
    const xml = await file.text()
    if (
      !/^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg[\s>]/i.test(xml) ||
      /<!DOCTYPE|<!ENTITY|<([\w-]+:)?(script|foreignObject)\b|\son[\w-]+\s*=|javascript:/i.test(
        xml,
      )
    )
      return null
  } else if (!valid) return null
  const bucket = client.storage.from("property-photos")
  const ext = svg ? "svg" : file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1]
  const path = p + "/" + (logo ? "logo-" + Date.now() : crypto.randomUUID()) + "." + ext
  const { error } = await bucket.upload(path, file, { contentType: file.type })
  return error ? null : bucket.getPublicUrl(path).data.publicUrl
}

// Los enlaces de Compartir en Maps pueden venir acortados. Nunca seguimos
// una redirección a un destino arbitrario desde el servidor.
export async function resolveMap(input: string) {
  const direct = coordinates(input)
  if (direct || !URL.canParse(input)) return direct
  const url = new URL(input)
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !(
      url.hostname === "maps.app.goo.gl" ||
      (url.hostname === "goo.gl" && url.pathname.startsWith("/maps/"))
    )
  )
    return null
  try {
    const result = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(5000) })
    return coordinates(result.headers.get("location") || "")
  } catch {
    return null
  }
}

import { normalizeGuest, type Contact } from "@/lib/guests"
type Result = { saved: number; duplicates: { index: number; guest: string }[]; error?: string }
async function saveGuests(
  p: string,
  rows: unknown[],
  editing: string | null,
): Promise<Result> {
  const failed = (error: string) => ({ saved: 0, duplicates: [], error })
  if (!Array.isArray(rows) || !rows.length || rows.length > 2000)
    return failed("Cantidad de clientes inválida.")
  let entries: Contact[]
  try {
    entries = rows.map(normalizeGuest)
  } catch (e) {
    return failed(e instanceof Error ? e.message : "Datos inválidos.")
  }
  const client = await serverClient()
  if (!client) return failed("Iniciá sesión otra vez.")
  const { data, error } = await client.rpc("save_guests", { p, entries, editing })
  if (error)
    return failed(
      error.code === "42501"
        ? "No tenés permiso para editar clientes."
        : "No se guardaron los cambios. Revisá los datos.",
    )
  return data as Result
}
export async function createGuest(p: string, fields: unknown) {
  return saveGuests(p, [fields], null)
}
export async function editGuest(p: string, id: string, fields: unknown) {
  if (!id) throw Error("Falta el cliente")
  return saveGuests(p, [fields], id)
}

export async function importGuests(p: string, rows: unknown[]) {
  return saveGuests(p, rows, null)
}

export async function tourProgress(marca: string) {
  return read<string[]>("panel_guia", { marca })
}
export async function loadSetup(p: string) {
  return read<import("@/lib/tour").Setup>("panel_arranque", { p })
}

export async function watchCounts(p: string, page: number) {
  if (!Number.isSafeInteger(page) || page < 1 || page > 1000000) throw Error("Página inválida")
  return read<import("@/lib/availability-watch").WatchCount[]>("watch_counts", {
    p,
    page_no: String(page),
  })
}
