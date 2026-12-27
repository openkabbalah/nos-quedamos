import Image from "next/image"
import { ArrowRight, MapPin, Users } from "lucide-react"
import { MarketingExitLink, JsonLd, site, display } from "@/components/landing/site"
import {
  bookingLink,
  services,
  type Listing,
  type Filters,
  type Directory,
} from "@/lib/directory"
import { pesos } from "@/lib/money"
const itemUrl = (p: Listing) => (p.free ? "/alojamientos/aviso/" + p.slug : "/" + p.slug)
function photoUrl(photo: string | null, absolute = false) {
  if (!photo) return undefined
  try {
    const url = new URL(photo, site)
    if (url.protocol === "https:" || url.protocol === "http:")
      return !absolute && photo.startsWith("/") && !photo.startsWith("//") ? photo : url.href
  } catch {
    return undefined
  }
}
export function Card({ item: p, filters }: { item: Listing; filters: Filters }) {
  const photo = photoUrl(p.photo) || "/sierras.svg"
  const optimize =
    photo.startsWith("/") ||
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/property-photos\//.test(
      photo,
    )
  const location = [p.locality, p.province].filter(Boolean).join(", ")
  const chips = Array.from(
    new Set([...(p.max_pets > 0 ? ["Acepta mascotas"] : []), ...p.amenities]),
  ).slice(0, 3)
  return (
    <MarketingExitLink
      href={p.free ? itemUrl(p) : bookingLink(p.slug, filters)}
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm hover:shadow-lg"
    >
      <div className="relative aspect-[1.55] overflow-hidden bg-[#E6FBFE]">
        <Image
          unoptimized={!optimize}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 365px"
          fill
          alt={p.name}
          className="object-cover motion-safe:transition-transform motion-safe:group-hover:scale-105"
          src={photo}
        />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 wrap-anywhere">
        <strong className="self-start rounded-full bg-cyan-50 px-3 py-1 text-sm">
          {p.free ? "Consultá al dueño" : "Destacado"}
        </strong>
        <h2 style={display} className="text-2xl text-[#0B2A33]">
          {p.name}
        </h2>
        {location && (
          <p className="flex items-center gap-2 text-sm">
            <MapPin className="shrink-0" size={16} />
            {location}
          </p>
        )}
        {p.capacity && (
          <p className="flex items-center gap-2 text-sm">
            <Users size={16} />
            Hasta {p.capacity} {p.capacity === 1 ? "persona" : "personas"}
          </p>
        )}
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <li
                key={p.free ? (services[chip as keyof typeof services] ?? chip) : chip}
                className="rounded-full bg-[#E6FBFE] px-3 py-1 text-xs font-medium text-[#075E6E]"
              >
                {p.free ? (services[chip as keyof typeof services] ?? chip) : chip}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-auto flex items-center justify-between gap-2 border-t border-black/10 pt-4 text-sm">
          {p.price != null ? (
            <span>
              Desde <strong className="text-lg">{pesos(BigInt(p.price))}</strong> por noche
            </span>
          ) : (
            "Consultá las tarifas"
          )}
          <ArrowRight className="shrink-0 rounded-full bg-primary p-2" size={34} />
        </p>
      </div>
    </MarketingExitLink>
  )
}

export function ItemList({ result, offset }: { result: Directory; offset: number }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "ItemList",
        numberOfItems: result.total,
        itemListElement: result.items.map((p, i) => ({
          "@type": "ListItem",
          position: offset + i + 1,
          item: {
            "@type": "LodgingBusiness",
            name: p.name,
            "@id": site + itemUrl(p) + "#alojamiento",
            priceRange:
              p.price !== null
                ? "Desde ARS " + pesos(BigInt(p.price)) + " por noche"
                : undefined,
            url: site + itemUrl(p),
            image: photoUrl(p.photo, true),
            address:
              p.locality || p.province
                ? {
                    "@type": "PostalAddress",
                    addressLocality: p.locality ?? undefined,
                    addressRegion: p.province ?? undefined,
                  }
                : undefined,
            petsAllowed: p.max_pets > 0,
          },
        })),
      }}
    />
  )
}
