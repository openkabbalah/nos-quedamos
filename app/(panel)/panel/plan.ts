"use server"
import { serverClient } from "@/lib/supabase/server"
import { backend } from "@/lib/booking-server"
import { calendarLinkError, type PlanData } from "@/lib/plan"

async function client() {
  const c = await serverClient()
  if (!c) throw Error("Falta la sesión")
  return c
}
export async function loadPlan(p: string) {
  const { data, error } = await (await client()).rpc("panel_plan", { p })
  if (error) throw Error("No se pudo leer el plan")
  return data as PlanData
}
export async function updatePlan(
  p: string,
  op: "template" | "feed_add" | "feed_remove" | "upgrade",
  payload: Record<string, string>,
): Promise<PlanData | string> {
  if (op === "feed_add") {
    const message = calendarLinkError(payload.url ?? "")
    if (message) return message
  }
  const { data, error } = await (await client()).rpc("panel_plan_set", { p, op, payload })
  if (error)
    return error.code === "23505"
      ? "Ese calendario ya está conectado a la unidad."
      : error.code === "42501"
        ? "Esta función es del plan Pro."
        : "No se pudo guardar. Revisá los datos."
  return data as PlanData
}
// Descarga los calendarios del alojamiento ahora, sin esperar la sincronización automática.
export async function syncNow(p: string, unit?: string): Promise<PlanData | string> {
  const plan = await loadPlan(p)
  if (!plan.pro) return "Esta función es del plan Pro."
  for (const f of plan.feeds) {
    if (unit && f.unit !== unit) continue
    let body: string | null = null
    try {
      const res = await fetch(f.url, {
        cache: "no-store",
        redirect: "follow",
        signal: AbortSignal.timeout(15000),
      })
      body = res.ok ? (await res.text()).slice(0, 2_000_000) : null
    } catch {}
    const { error } = await backend().rpc("ical_feed_apply", { f: f.id, body })
    if (error) return "No pudimos aplicar el calendario. Volvé a sincronizar."
  }
  return loadPlan(p)
}
