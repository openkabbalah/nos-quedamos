import { Cancel } from "./cancel"
export const metadata = {
  title: "Baja del aviso de disponibilidad",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
}
export default function Page() {
  return (
    <main className="mx-auto max-w-lg space-y-4 px-5 py-16">
      <h1 className="text-2xl font-bold">Aviso de disponibilidad</h1>
      <Cancel />
    </main>
  )
}
