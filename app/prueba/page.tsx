import type { Metadata } from "next"
import { contactoWhatsApp } from "@/lib/contacto"
import { limpiarNombre } from "@/supabase/functions/whatsapp-bot/reserva-prueba"
import { Simulador } from "./simulador"

export const metadata: Metadata = {
  title: "Reserva de prueba | Nos Quedamos",
  robots: { index: false, follow: false },
}

export default async function Prueba({
  searchParams,
}: {
  searchParams: Promise<{ nombre?: string | string[] }>
}) {
  const { nombre } = await searchParams
  return (
    <Simulador
      nombre={limpiarNombre(typeof nombre === "string" ? nombre : "")}
      whatsapp={"https://wa.me/" + contactoWhatsApp}
    />
  )
}
