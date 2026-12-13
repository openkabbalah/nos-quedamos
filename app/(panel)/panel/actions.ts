"use server"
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
