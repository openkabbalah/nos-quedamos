import "server-only"
import type { GoogleReviews } from "./booking"

// Places API (New). Google devuelve como máximo 5 reseñas por lugar. No se guardan
// en la base: se piden al mostrar la página, con una copia en memoria por una hora.
const key = () => process.env.GOOGLE_PLACES_KEY
const memory = new Map<string, { at: number; data: GoogleReviews | null }>()

type ApiReview = {
  rating?: number
  text?: { text?: string }
  relativePublishTimeDescription?: string
  authorAttribution?: { displayName?: string; uri?: string; photoUri?: string }
}
export async function googleReviews(place?: string | null): Promise<GoogleReviews | null> {
  if (!place || !key()) return null
  const hit = memory.get(place)
  if (hit && Date.now() - hit.at < 3600_000) return hit.data
  let data: GoogleReviews | null = null
  try {
    const res = await fetch(
      "https://places.googleapis.com/v1/places/" +
        encodeURIComponent(place) +
        "?languageCode=es",
      {
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
        headers: {
          "X-Goog-Api-Key": key()!,
          "X-Goog-FieldMask": "rating,userRatingCount,reviews,googleMapsUri",
        },
      },
    )
    if (res.ok) {
      const json = (await res.json()) as {
        rating?: number
        userRatingCount?: number
        googleMapsUri?: string
        reviews?: ApiReview[]
      }
      data = {
        rating: json.rating ?? null,
        count: json.userRatingCount ?? 0,
        url: json.googleMapsUri ?? "https://www.google.com/maps/place/?q=place_id:" + place,
        items: (json.reviews ?? [])
          .filter((r) => r.text?.text)
          .map((r) => ({
            rating: r.rating ?? 0,
            text: r.text?.text ?? "",
            when: r.relativePublishTimeDescription ?? "",
            author: r.authorAttribution?.displayName ?? "Usuario de Google",
            authorUrl: r.authorAttribution?.uri ?? null,
            photo: r.authorAttribution?.photoUri ?? null,
          })),
      }
    }
  } catch {}
  memory.set(place, { at: Date.now(), data })
  return data
}

export type PlaceMatch = {
  id: string
  name: string
  address: string
  rating: number | null
  count: number
}
export async function searchPlaces(query: string): Promise<PlaceMatch[] | null> {
  if (!key()) return null
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key()!,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount",
    },
    body: JSON.stringify({
      textQuery: query.slice(0, 200),
      languageCode: "es",
      regionCode: "AR",
    }),
  })
  if (!res.ok) return []
  const json = (await res.json()) as {
    places?: {
      id: string
      displayName?: { text?: string }
      formattedAddress?: string
      rating?: number
      userRatingCount?: number
    }[]
  }
  return (json.places ?? []).slice(0, 5).map((p) => ({
    id: p.id,
    name: p.displayName?.text ?? "",
    address: p.formattedAddress ?? "",
    rating: p.rating ?? null,
    count: p.userRatingCount ?? 0,
  }))
}
