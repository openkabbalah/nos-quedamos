"use server"
import { serverClient } from "@/lib/supabase/server"
import { localDate } from "@/lib/dates"

export async function loadOperations(p: string, page: string) {
  const client = await serverClient()
  if (!client) throw Error()
  if (page === "Experiencias") {
    const { data, error } = await client
      .from("extra_slots")
      .select(
        "*,extras(name),experience_sales(contact,quantity,amount),booking_extras(quantity,bookings(code,status,guests(name)))",
      )
      .eq("property_id", p)
      .order("starts_at")
    if (error) throw error
    return { slots: data }
  }
  if (page === "Grupos") {
    const { data, error } = await client
      .from("group_quotes")
      .select("*")
      .eq("property_id", p)
      .order("created_at", { ascending: false })
    if (error) throw error
    return { groups: data }
  }
  const { data: days } = await client
    .from("holidays")
    .select("day,name")
    .eq("property_id", p)
    .eq("long_weekend", true)
    .gte("day", localDate(new Date()))
    .lte("day", localDate(new Date(Date.now() + 30 * 86400000)))
  const { data: types } = await client
    .from("unit_types")
    .select("id,name,base_price")
    .eq("property_id", p)
  const { data: rates } = await client
    .from("rates")
    .select("day,unit_type_id")
    .eq("property_id", p)
    .gte("day", localDate(new Date()))
  return {
    alerts: days?.flatMap(
      (d) =>
        types
          ?.filter(
            (t) =>
              t.base_price && !rates?.some((r) => r.day === d.day && r.unit_type_id === t.id),
          )
          .map((t) => ({
            day: d.day,
            title: d.name + " · " + t.name,
            type: t.id,
            price: Number((BigInt(t.base_price) * 115n + 5000n) / 10000n),
          })) ?? [],
    ),
  }
}
export async function updateOperation(p: string, f: FormData) {
  const c = await serverClient()
  if (!c) return false
  const id = f.get("id"),
    price = Number(f.get("price"))
  if (!Number.isSafeInteger(price) || price <= 0) return false
  if (f.has("day")) {
    const { error } = await c.rpc("panel_apply", {
      p,
      cmd: { action: "rate", type: id, start: f.get("day"), end: f.get("day"), price, min: 2 },
    })
    return !error
  }
  const total = BigInt(price) * 100n
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) return false
  const { error } = await c
    .from("group_quotes")
    .update({ detail: f.get("detail"), total: Number(total), status: "offered" })
    .eq("property_id", p)
    .eq("id", id)
    .eq("status", "requested")
    .select("id")
    .single()
  return !error
}
