import { revalidatePath } from "next/cache"
import Link from "next/link"
import { Details } from "@/app/alojamientos/details"
import type { Notice } from "@/lib/free-listings"
import { admin } from "../acceso"

async function moderate(form: FormData) {
  "use server"
  const client = await admin()
  const { data, error } = await client.rpc("free_moderate", {
    action: form.get("action"),
    target: form.get("slug"),
    reviewed: form.get("reviewed"),
    page_no: 1,
  })
  if (error || !data)
    throw Error("El aviso pudo cambiar. Actualizá la página antes de moderar.")
  revalidatePath("/admin/avisos")
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>
}) {
  const client = await admin(),
    page = Math.min(1000000, Math.max(1, Math.floor(Number((await searchParams).pagina) || 1)))
  const { data, error } = await client.rpc("free_moderate", {
    action: "list",
    target: null,
    reviewed: null,
    page_no: page,
  })
  if (error) throw Error("No se pudieron consultar los avisos.")
  const rows = data as Notice[]
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
      <Link href="/admin">← Administración</Link>
      <h1 className="text-3xl font-bold">Avisos gratuitos</h1>
      {rows.length === 0 && <p>No hay avisos en esta página.</p>}
      {rows.map((r) => (
        <article
          key={r.slug}
          className="grid min-w-0 gap-4 rounded-2xl border p-4 wrap-anywhere"
        >
          <p>
            {r.status} · {r.clicks} consultas este mes
            {r.referral_code ? " · Recomendado por " + r.referral_code : ""}
          </p>
          <Details p={r.profile} />
          <p>
            {r.email} · +{r.profile.whatsapp}
          </p>
          <form action={moderate} className="flex flex-wrap gap-2">
            <input type="hidden" name="slug" value={r.slug} />
            <input type="hidden" name="reviewed" value={r.updated_at} />
            {Object.entries({
              publicado: "Aprobar",
              rechazado: "Rechazar",
              baja: "Dar de baja",
            }).map(
              ([value, label]) =>
                (r.status === "pendiente" || (value === "baja" && r.status !== "baja")) && (
                  <button
                    key={value}
                    className="rounded-lg border px-4 py-2 font-semibold"
                    name="action"
                    value={value}
                  >
                    {label}
                  </button>
                ),
            )}
          </form>
        </article>
      ))}
      {page > 1 && <Link href={"?pagina=" + (page - 1)}>Anterior</Link>}
      {rows.length === 12 && <Link href={"?pagina=" + (page + 1)}>Siguiente</Link>}
    </main>
  )
}
