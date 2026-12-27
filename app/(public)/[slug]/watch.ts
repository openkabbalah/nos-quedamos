"use server"
import { rpc } from "@/lib/booking-server"
import { headers } from "next/headers"
import { watchIpHash } from "@/lib/watch-ip"
import type { StayRequest } from "@/lib/booking"
import { watchPayload } from "@/lib/availability-watch"

async function digest(token: string) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("")
}
export async function watch(r: StayRequest, form: FormData) {
  if (process.env.AVAILABILITY_WATCHES === "0") return { error: "Los avisos están en pausa." }
  const payload = watchPayload(r, form)
  if (!payload)
    return { error: "Revisá los datos y el permiso. La llegada debe ser posterior a hoy." }
  const token = (crypto.randomUUID() + crypto.randomUUID()).replaceAll("-", "")
  const status = await rpc<string>("watch_create", {
    payload: { ...payload, ipHash: watchIpHash(await headers()) },
    digest: await digest(token),
  })
  switch (status) {
    case "created":
      return { token }
    case "duplicate":
      return { error: "Ya hay un aviso para esta búsqueda y correo. No se enviará otro." }
    case "available":
      return { error: "¡Ya hay lugar! Volvé a consultar la disponibilidad." }
    case "limited":
      return { error: "Alcanzaste el límite de solicitudes. Probá en una hora." }
    default:
      return { error: "No podemos activar un aviso para esas fechas." }
  }
}
export async function cancelWatch(token: string) {
  if (!/^[a-f0-9]{64}$/.test(token)) return false
  await rpc("watch_cancel", { digest: await digest(token) })
  return true
}
