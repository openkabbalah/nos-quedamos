import { ArrowLeft, CalendarDays, MessageCircle, Tag } from "lucide-react"
import Link from "next/link"
import { MarketingPixel } from "@/components/analytics/meta-pixel"
import { Logo } from "@/components/logo"
import { Form } from "./form"

export const metadata = {
  title: "Publicá gratis tus fechas libres | Nos Quedamos",
  description:
    "¿Te quedaron fechas libres? Publicalas con un precio especial. El viajero te escribe directo a tu WhatsApp.",
}

const STEPS = [
  [CalendarDays, "Cargás los días libres", "Los que todavía no tenés reservados."],
  [Tag, "Les ponés un precio especial", "Más bajo que el normal, así se ocupan."],
  [MessageCircle, "Te escriben a tu WhatsApp", "Se publica al instante y arreglás directo."],
] as const

export default function Page() {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-8">
      <Link
        className="flex h-11 items-center gap-1.5 justify-self-start rounded-full bg-[#22D3EE] px-4 text-sm font-bold text-[#0B2A33]"
        href="/ofertas"
      >
        <ArrowLeft aria-hidden className="size-5" /> Volver a las ofertas
      </Link>
      <header className="grid gap-2 text-center">
        <p className="flex items-center justify-center gap-2 font-semibold">
          <Logo size={28} /> Fechas Libres · Nos Quedamos
        </p>
        <h1 className="text-3xl font-bold text-balance">
          ¿Te quedaron fechas libres? Publicalas gratis
        </h1>
        <p className="text-lg text-neutral-700">
          Con un precio especial. El viajero te escribe directo a tu WhatsApp.
        </p>
      </header>
      <section className="grid gap-3 rounded-2xl bg-neutral-100 p-4">
        <h2 className="font-bold">¿Qué son las fechas libres?</h2>
        <p className="text-sm">
          Son los días que tu alojamiento sigue sin reserva. Publicalos con descuento para que
          alguien los aproveche.
        </p>
        <ol className="grid gap-3">
          {STEPS.map(([Icon, title, text]) => (
            <li key={title} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#22D3EE] text-[#0B2A33]"
              >
                <Icon className="size-5" />
              </span>
              <p>
                <strong className="block">{title}</strong>
                <span className="text-sm text-neutral-700">{text}</span>
              </p>
            </li>
          ))}
        </ol>
        <p className="text-sm font-semibold">Publicar es gratis y no cobramos comisión.</p>
      </section>
      <Form />
      <Link
        className="flex h-12 items-center justify-center rounded-xl border-2 border-[#0B2A33] font-bold"
        href="/ofertas"
      >
        Ver las ofertas publicadas
      </Link>
      <MarketingPixel />
    </main>
  )
}
