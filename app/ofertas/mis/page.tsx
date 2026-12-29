import { Manage } from "./manage"

export const metadata = { title: "Mis fechas libres | Nos Quedamos", robots: { index: false } }

export default function Page() {
  return (
    <main className="mx-auto grid max-w-md gap-6 px-4 py-8">
      <h1 className="text-center text-2xl font-bold">Mis fechas libres</h1>
      <Manage />
    </main>
  )
}
