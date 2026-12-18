"use server"
import { admin } from "../acceso"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { etapas, origenes } from "@/lib/leads"

export async function guardar(_: string, f: FormData) {
  const db = await admin()
  const read = (name: string) => String(f.get(name) ?? "").trim()
  let id = read("id")
  const op = read("op")
  const tabla = db.from("leads")
  const fail = "No se pudo guardar. Revisá los datos y volvé a intentar."
  if (op === "datos") {
    const whatsapp = read("whatsapp").replace(/[\s().-]/g, "")
    if (!/^\+[1-9]\d{7,14}$/.test(whatsapp))
      return "Ingresá el WhatsApp con + y código de país."
    const origen = read("origen")
    if (
      !origenes.includes(origen) ||
      (read("email") && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(read("email")))
    )
      return "Revisá el correo y el origen."
    const data = {
      whatsapp,
      origen,
      nombre_contacto: read("nombre_contacto") || null,
      nombre_alojamiento: read("nombre_alojamiento") || null,
      localidad: read("localidad") || null,
      email: read("email") || null,
      cantidad_unidades: read("cantidad_unidades") || null,
      usa_booking_airbnb: read("usa_booking_airbnb") || null,
      codigo_referido: read("codigo_referido") || null,
      property_id: read("property_id") || null,
      notas: read("notas") || null,
      proximo_seguimiento: read("proximo_seguimiento") || null,
    }
    const result = await (
      id
        ? tabla.update(data).eq("id", id)
        : tabla.upsert(data, { onConflict: "whatsapp", ignoreDuplicates: true })
    )
      .select("id")
      .maybeSingle()
    if (result.error?.code === "23505" || (!result.error && !id && !result.data))
      return "Ya existe un lead con ese WhatsApp."
    if (!result.data) return fail
    id = result.data.id
  } else if (id) {
    const etapa = read("etapa")
    const motivo = read("motivo")
    if (op === "etapa" && Object.hasOwn(etapas, etapa) && etapa !== "perdido") {
      const { error } = await db.rpc("lead_set_etapa", { lead_id: id, etapa })
      if (error) return fail
    } else {
      const patch =
        op === "perder" && motivo
          ? { etapa: "perdido", motivo_perdida: motivo }
          : op === "bot"
            ? { bot_activo: read("activar") === "si" }
            : null
      if (!patch) return "Indicá el motivo."
      const { error } = await tabla.update(patch).eq("id", id).select("id").single()
      if (error) return fail
    }
  } else return fail
  revalidatePath("/admin/leads")
  redirect("/admin/leads?id=" + encodeURIComponent(id) + "&ok=1")
}
