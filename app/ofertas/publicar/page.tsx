import Link from "next/link"
import { Form } from "./form"

export const metadata = {
  title: "Publicá gratis tus fechas libres | Nos Quedamos",
  description:
    "¿Te quedaron fechas libres? Publicalas con un precio especial. El viajero te escribe directo a tu WhatsApp.",
}

export default function Page() {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-8">
      <header className="grid gap-2 text-center">
        <p className="font-semibold">Fechas Libres · Nos Quedamos</p>
        <h1 className="text-3xl font-bold text-balance">Publicá gratis tus fechas libres</h1>
        <p className="text-lg text-neutral-700">
          El viajero te escribe directo a tu WhatsApp. Sin comisiones.
        </p>
        <p className="text-sm text-neutral-500">Lo cargás en 3 minutos.</p>
      </header>
      <Form />
      <Link className="text-center text-sm underline" href="/ofertas">
        Ver las ofertas publicadas
      </Link>
    </main>
  )
}
