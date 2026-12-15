import { headers } from "next/headers"
import { getProperty } from "@/lib/booking-server"
import { VisitNotice } from "./notice"

export default async function NotFound() {
  // El contacto depende únicamente del dominio verificado, nunca del historial del token.
  const host = (await headers()).get("host")?.split(":")[0].toLowerCase()
  const slug =
    host &&
    process.env.BOOKING_DOMAINS?.split(",")
      .map((pair) => pair.trim().split("="))
      .find(([domain]) => domain === host)?.[1]
  const property = slug ? await getProperty(slug).catch(() => null) : null
  return <VisitNotice contact={property} />
}
