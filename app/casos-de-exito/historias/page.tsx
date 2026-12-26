import type { Metadata } from "next"
import "@fontsource-variable/outfit/index.css"
import { Placas } from "./placas"

export const metadata: Metadata = {
  title: "Placas para historias · Nos Quedamos",
  robots: { index: false, follow: false },
}

export default function Historias() {
  return (
    <main className="mx-auto max-w-5xl px-5 py-10" style={{ color: "#0B2A33" }}>
      <h1 className="text-2xl font-bold">Placas para las historias destacadas</h1>
      <p className="mt-2 mb-8 text-sm">
        Mantené apretada cada placa para guardarla. En Instagram, subila como historia, agregá
        el sticker «Enlace» en el espacio libre de abajo y pegá su enlace.
      </p>
      <Placas />
    </main>
  )
}
