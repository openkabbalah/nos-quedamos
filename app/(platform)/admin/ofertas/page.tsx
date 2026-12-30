import { revalidatePath } from "next/cache"
import Link from "next/link"
import type { Offer } from "@/app/ofertas/types"
import { money, shortDate } from "../../../../supabase/functions/_shared/offer"
import { admin } from "../acceso"

async function moderate(form: FormData) {
  "use server"
  const client = await admin()
  const { error } = await client.rpc("offer_moderate", {
    action: form.get("action"),
    target: form.get("id"),
  })
  if (error) throw Error("No se pudo moderar la oferta.")
  revalidatePath("/admin/ofertas")
}

export default async function Page() {
  const client = await admin()
  const { data, error } = await client.rpc("offer_moderate", { action: "list", target: null })
  if (error) throw Error("No se pudieron consultar las ofertas.")
  const rows = data as Offer[]
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
      <Link href="/admin">← Administración</Link>
      <h1 className="text-3xl font-bold">Fechas Libres</h1>
      <p>
        {rows.length} alojamientos · {rows.filter((r) => r.channel === "web").length} por la
        web · {rows.filter((r) => r.channel === "whatsapp").length} por WhatsApp
      </p>
      {rows.map((r) => (
        <article key={r.id} className="grid gap-2 rounded-2xl border p-4 wrap-anywhere">
          <p className="font-bold">
            {r.name} · {r.locality}
          </p>
          <p>
            {r.whatsapp} · {r.channel === "web" ? "Web" : "WhatsApp"}
          </p>
          {r.terms && <p>Condiciones: {r.terms}</p>}
          {r.photo && (
            <a className="underline" href={r.photo} target="_blank" rel="noopener noreferrer">
              Ver foto
            </a>
          )}
          {r.dates.map((d) => (
            <p key={d.id}>
              {shortDate(d.from)} al {shortDate(d.to)} · {money(d.normal)} → {money(d.price)} ·{" "}
              {d.approved ? `publicada, ${d.clicks} consultas` : "pendiente"}
            </p>
          ))}
          <form action={moderate} className="flex flex-wrap gap-2">
            <input type="hidden" name="id" value={r.id} />
            {(r.dates.some((d) => !d.approved)
              ? [
                  ["approve", "Aprobar"],
                  ["reject", "Rechazar pendientes"],
                  ["remove", "Dar de baja"],
                ]
              : [["remove", "Dar de baja"]]
            ).map(([value, label]) => (
              <button
                key={value}
                className="rounded-lg border px-4 py-2 font-semibold"
                name="action"
                value={value}
              >
                {label}
              </button>
            ))}
          </form>
        </article>
      ))}
    </main>
  )
}
