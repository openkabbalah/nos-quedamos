import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getProperty } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
import { Booking } from "@/components/booking/booking"
import { ModulePage } from "@/components/booking/module-page"
import "@fontsource/cormorant-garamond/latin-600.css"

type Props = { params: Promise<{ slug: string }> }
export const dynamic = "force-dynamic"
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  if (!process.env.SUPABASE_SECRET_KEY) return {}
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
      images: p.gallery.slice(0, 1),
      locale: "es_AR",
      type: "website",
    },
  }
}
export default async function Page({ params }: Props) {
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
  return <Booking key={property.id} property={property} />
}
