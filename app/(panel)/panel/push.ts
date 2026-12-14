"use server"
import { serverClient } from "@/lib/supabase/server"

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } }

// Guarda o borra el dispositivo de la persona logueada (RLS: solo sus propias filas).
export async function savePush(sub: Sub) {
  const c = await serverClient()
  if (!c) throw Error("Falta la sesión")
  if (!/^https:\/\//.test(sub.endpoint)) throw Error("Suscripción inválida")
  await c.from("push_subscriptions").delete().eq("endpoint", sub.endpoint)
  const { error } = await c.from("push_subscriptions").insert({
    endpoint: sub.endpoint,
    p256dh: sub.keys.p256dh,
    auth: sub.keys.auth,
  })
  if (error) throw Error("No se pudieron activar las notificaciones")
}

export async function removePush(endpoint: string) {
  const c = await serverClient()
  if (!c) return
  await c.from("push_subscriptions").delete().eq("endpoint", endpoint)
}
