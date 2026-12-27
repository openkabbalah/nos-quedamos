import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getProperty } from "@/lib/booking-server"
import { googleReviews } from "@/lib/google"
import { appUrl } from "@/lib/supabase/config"
import { watchGroup } from "@/lib/availability-watch"
import { Booking } from "@/components/booking/booking"
import { ModulePage } from "@/components/booking/module-page"
import { PaymentResult } from "@/components/booking/payment-result"
import { paymentResult } from "./result"
import "@fontsource-variable/fraunces"

type Query = Record<string, string>
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Query> }
function returning(q: Query) {
  return (
    "external_reference" in q &&
    ("payment_id" in q || "collection_status" in q || "status" in q)
  )
}
export const dynamic = "force-dynamic"
// Foto elegida para la vista previa al compartir; el resto usa la primera de la galería.
const shareImages: Record<string, { url: string; width: number; height: number }> = {
  "alma-calma": { url: "/alma-calma/compartir.jpg", width: 1200, height: 900 },
}
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params
  if (!process.env.SUPABASE_SECRET_KEY) return {}
  if (returning(await searchParams))
    return {
      title: "Resultado de la reserva",
      robots: { index: false, follow: false },
      referrer: "no-referrer",
    }
  const p = await getProperty(slug)
  if (!p) return {}
  const title = p.name + " · Reservas en " + p.location
  const description = p.description?.slice(0, 160)
  return {
    title,
    description,
    robots: { index: true },
    metadataBase: new URL(appUrl),
    openGraph: {
      title,
      description,
      url: "/" + slug,
      images: shareImages[slug] ? [shareImages[slug]] : p.gallery.slice(0, 1),
      locale: "es_AR",
      type: "website",
    },
  }
}
export default async function Page({ params, searchParams }: Props) {
  if (!process.env.SUPABASE_SECRET_KEY)
    return (
      <ModulePage
        title="Página de reservas"
        subtitle="El alojamiento todavía no configuró el acceso a reservas."
      />
    )
  const { slug } = await params
  const property = await getProperty(slug)
  if (!property) notFound()
  const q = await searchParams
  if (returning(q)) {
    const reference = typeof q.external_reference === "string" ? q.external_reference : ""
    return (
      <PaymentResult
        key={reference}
        property={property}
        reference={reference}
        initial={await paymentResult(slug, reference)}
      />
    )
  }
  const initial =
    /^\d{4}-\d{2}-\d{2}$/.test(q.desde) &&
    /^\d{4}-\d{2}-\d{2}$/.test(q.hasta) &&
    q.hasta > q.desde &&
    Number.isFinite(Date.parse(q.hasta)) &&
    Number.isFinite(Date.parse(q.desde))
      ? {
          checkIn: q.desde,
          checkOut: q.hasta,
          ...watchGroup(q, property.maxPets),
          adults: Math.max(1, Math.min(100, parseInt(q.personas) || 2)),
        }
      : undefined
  const google = await googleReviews(property.googlePlace)
  return (
    <Booking
      watches={process.env.AVAILABILITY_WATCHES !== "0" && !!property.waitlist}
      initial={initial}
      key={property.id}
      property={{ ...property, google }}
    />
  )
}
