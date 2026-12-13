"use server"
import { serverClient } from "@/lib/supabase/server"
import { searchPlaces, type PlaceMatch } from "@/lib/google"
import type { ReviewsData } from "@/lib/plan"

async function client() {
  const c = await serverClient()
  if (!c) throw Error("Falta la sesión")
  return c
}
export async function loadReviews(p: string) {
  const { data, error } = await (await client()).rpc("panel_reviews", { p })
  if (error) throw Error("No se pudieron leer las reseñas")
  return data as ReviewsData
}
export async function updateReviews(
  p: string,
  op: "reply" | "google",
  payload: Record<string, string>,
): Promise<ReviewsData | string> {
  const { data, error } = await (await client()).rpc("panel_review_set", { p, op, payload })
  if (error)
    return error.code === "42501" ? "Esta función es del plan Pro." : "No se pudo guardar."
  return data as ReviewsData
}
// Busca el perfil de Google del alojamiento. Solo para dueños con sesión.
export async function findPlaces(p: string, query: string): Promise<PlaceMatch[] | string> {
  await loadReviews(p)
  if (query.trim().length < 3) return "Escribí el nombre y la localidad."
  const found = await searchPlaces(query).catch(() => [])
  if (found === null)
    return "La búsqueda en Google todavía no está activa. Avisanos y la habilitamos."
  return found
}
