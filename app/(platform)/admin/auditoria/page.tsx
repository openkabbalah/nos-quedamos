import Link from "next/link"
import { states } from "@/lib/panel"
import { admin } from "../acceso"
import "../admin.css"

export const metadata = {
  title: "Auditoría de reservas · Nos Quedamos",
  robots: { index: false, follow: false },
}
const limite = 50
export default async function Auditoria({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>
}) {
  const db = await admin()
  const n = Number((await searchParams).pagina)
  const pagina = Number.isInteger(n) && n > 0 && n <= 1000000 ? n : 1
  const desde = (pagina - 1) * limite
  const { data, count, error } = await db
    .from("auditoria_reservas")
    .select("property_id,alojamiento,codigo,estado,descripcion", { count: "exact" })
    .order("alojamiento")
    .order("property_id")
    .order("codigo")
    .order("descripcion")
    .range(desde, desde + limite - 1)
  return (
    <main className="platform">
      <Link href="/admin" className="inline-block py-3 underline">
        ← Administración
      </Link>
      <h1>Auditoría de reservas</h1>
      {error || !data || count === null ? (
        <p role="alert">
          No pudimos consultar la auditoría. Volvé a intentar en unos minutos.
        </p>
      ) : (
        <>
          <p>
            {count === 0
              ? "No hay problemas detectados."
              : count === 1
                ? "1 problema detectado."
                : count + " problemas detectados."}{" "}
            Cada fila indica un control que conviene revisar. Una reserva puede aparecer más de
            una vez.
          </p>
          <ul className="divide-y rounded-2xl border">
            {data.map((row) => (
              <li
                className="grid gap-2 p-4 sm:grid-cols-2 sm:items-center"
                key={JSON.stringify([row.property_id, row.codigo, row.descripcion])}
              >
                <div>
                  <strong>{row.alojamiento || row.property_id}</strong>
                  <div className="text-sm text-muted-foreground">
                    Reserva {row.codigo} · {states[row.estado] ?? row.estado}
                  </div>
                </div>
                <div className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-950">
                  {row.descripcion}
                </div>
              </li>
            ))}
          </ul>
          <nav aria-label="Páginas de auditoría" className="flex justify-between gap-2 py-4">
            {pagina > 1 && (
              <Link href={"?pagina=" + (data.length ? pagina - 1 : 1)}>
                {data.length ? "← Anterior" : "Volver al inicio"}
              </Link>
            )}
            {desde + limite < count && (
              <Link className="ml-auto" href={"?pagina=" + (pagina + 1)}>
                Siguiente →
              </Link>
            )}
          </nav>
        </>
      )}
    </main>
  )
}
