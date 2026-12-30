import Link from "next/link"
import { MarketingPixel } from "@/components/analytics/meta-pixel"
import { Form } from "./form"

export const metadata = {
  title: "Publicá gratis tus fechas libres | Nos Quedamos",
  description:
    "¿Te quedaron fechas libres? Publicalas con un precio especial. El viajero te escribe directo a tu WhatsApp.",
}

const STEPS = [
  ["Cargás tus fechas", "Los días libres y el precio especial. Te lleva 3 minutos."],
  ["La publicamos", "La revisamos y en el día aparece en Ofertas."],
  ["Te escriben", "El viajero te consulta por WhatsApp y arreglan entre ustedes."],
]

export default function Page() {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-8">
      <header className="grid gap-2 text-center">
        <p className="font-semibold">Fechas Libres · Nos Quedamos</p>
        <h1 className="text-3xl font-bold text-balance">
          ¿Te quedaron fechas libres? Publicalas gratis
        </h1>
        <p className="text-lg text-neutral-700">
          Con un precio especial. El viajero te escribe directo a tu WhatsApp.
        </p>
      </header>
      <section className="grid gap-3 rounded-2xl bg-neutral-100 p-4">
        <h2 className="font-bold">Cómo funciona</h2>
        <ol className="grid gap-3">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-neutral-900 font-bold text-white"
              >
                {i + 1}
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
      <Link className="text-center text-sm underline" href="/ofertas">
        Ver las ofertas publicadas
      </Link>
      <MarketingPixel />
    </main>
  )
}
