import { Logo } from "@/components/logo"
import { Link2Off, RefreshCw } from "lucide-react"

export function VisitNotice({
  temporary = false,
  contact,
}: {
  temporary?: boolean
  contact?: { name: string; whatsapp: string } | null
}) {
  const phone = contact?.whatsapp?.replace(/\D/g, "")
  const Icon = temporary ? RefreshCw : Link2Off
  return (
    <main className="grid min-h-dvh place-items-center bg-[#F0FAFC] px-5 py-12 text-[#0B2A33]">
      <section className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-lg">
        <div className="flex items-center gap-2 bg-[#0B2A33] px-7 py-5 font-bold text-white">
          <Logo variant="claro" />
          Nos Quedamos
        </div>
        <div className="space-y-5 p-7 sm:p-9">
          <div className="grid size-14 place-items-center rounded-full bg-cyan-100">
            <Icon aria-hidden size={28} />
          </div>
          {contact && <p className="font-semibold">{contact.name}</p>}
          <h1 className="text-3xl font-bold tracking-tight">
            {temporary ? "No pudimos abrir el link" : "Este link ya no está vigente"}
          </h1>
          <p className="leading-relaxed text-slate-600">
            {temporary
              ? "Hubo un problema de conexión. Reintentá en unos minutos."
              : "Si tenés dudas sobre tu reserva, escribile directamente al alojamiento."}
          </p>
          {phone && (
            <a
              href={"https://wa.me/" + phone}
              referrerPolicy="no-referrer"
              className="block rounded-xl bg-[#22D3EE] px-4 py-3 text-center font-semibold hover:bg-cyan-300"
            >
              Escribí por WhatsApp
            </a>
          )}
        </div>
      </section>
    </main>
  )
}
