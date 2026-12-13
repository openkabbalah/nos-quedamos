import "server-only"
import { cache } from "react"
import { createClient } from "@supabase/supabase-js"
import type { Property } from "./booking"

export function backend() {
  const url = process.env.SUPABASE_SERVER_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY
  if (!url || !key) throw new Error("Falta configurar el servidor de reservas")
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
export async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await backend().rpc(name, args)
  if (error) throw new Error("No se pudo completar la operación", { cause: error })
  return data
}
export const getProperty = cache((slug: string) =>
  rpc<Property | null>("booking_page", { p_slug: slug }).then((p) =>
    p ? { ...p, slug } : null,
  ),
)
