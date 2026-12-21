import Link from "next/link"
import { redirect } from "next/navigation"
import { serverClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"

async function publicar(form: FormData) {
  "use server"
  const db = await serverClient()
  if (!db) redirect("/panel")
  const { error } = await db.rpc("publicar_borrador", { p: form.get("p") })
  redirect("/panel/publicar?estado=" + (error ? "error" : "publicado"))
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>
}) {
  const db = await serverClient(true)
  if (!db || !(await db.auth.getUser()).data.user) redirect("/panel")
  const { error: inviteError } = await db.rpc("accept_team")
  if (inviteError) throw Error("No se pudieron consultar las invitaciones.")
  const { data, error } = await db
    .from("properties")
    .select(
      "id,name,slug,location,description,policies,check_in,check_out,gallery,unit_types(name,capacity,base_price,units(name))",
    )
    .eq("status", "draft")
  if (error) throw Error("No se pudieron cargar los borradores.")
  const { estado } = await searchParams
  return (
    <main className="mx-auto max-w-2xl space-y-5 p-5 [overflow-wrap:anywhere]">
      <Link className="text-link underline" href="/panel">
        ← Volver al panel
      </Link>
      <h1 className="text-3xl font-bold">Revisá tu alojamiento</h1>
      {estado && (
        <p role="status">
          {estado === "publicado"
            ? "Tu alojamiento ya está publicado."
            : "No se pudo publicar. Revisá los permisos de tu cuenta."}
        </p>
      )}
      {!data.length && !estado && (
        <p>
          No tenés borradores. Si recibiste una invitación, aceptala y entrá al panel con ese
          correo.
        </p>
      )}
      {data.map((p) => (
        <article id={p.id} key={p.id} className="space-y-4 rounded-2xl border p-5">
          <h2 className="text-xl font-bold">
            {p.name} · {p.location}
          </h2>
          <p>{p.description}</p>
          {p.unit_types.map((t) => (
            <p key={t.name}>
              {t.units.length} × {t.name} · Hasta {t.capacity} personas · ${" "}
              {(Number(t.base_price) / 100).toLocaleString("es-AR")} por noche
            </p>
          ))}
          <p>
            Ingreso {p.check_in?.slice(0, 5)} · Salida {p.check_out?.slice(0, 5)}
          </p>
          <p>{p.policies}</p>
          <div className="flex flex-wrap gap-3">
            {p.gallery.map((url: string, i: number) => (
              <a
                key={url}
                className="text-link underline"
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                Foto {i + 1}
              </a>
            ))}
          </div>
          <p>
            Va a quedar disponible en /{p.slug}. Desde Ajustes del panel podés corregir el
            perfil y configurar los cobros antes de publicar.
          </p>
          <form action={publicar}>
            <input type="hidden" name="p" value={p.id} />
            <label className="mb-4 block">
              <input required type="checkbox" /> Revisé los datos y quiero hacer público el
              alojamiento.
            </label>
            <Button>Publicar alojamiento</Button>
          </form>
        </article>
      ))}
    </main>
  )
}
