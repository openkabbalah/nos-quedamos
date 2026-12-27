import Link from "next/link"
import { landingTheme } from "@/components/landing/site"
import { enabled } from "./server"
import Editor from "./editor"
export function ListingForm({ edit = false }: { edit?: boolean }) {
  return (
    <main style={landingTheme} className="mx-auto max-w-2xl px-5 py-10">
      <Link href="/alojamientos">← Alojamientos</Link>
      <h1 className="my-5 text-3xl font-bold">
        {edit ? "Gestioná tu aviso" : "Publicá gratis tu alojamiento"}
      </h1>
      <p className="mb-6">
        Los huéspedes te consultan por WhatsApp. Revisamos cada aviso antes de publicarlo y
        después de cada cambio.
      </p>
      {enabled ? <Editor privateLink={edit} /> : <p>Avisos en pausa.</p>}
    </main>
  )
}
