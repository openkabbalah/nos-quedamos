import { revalidatePath } from "next/cache"
import Link from "next/link"
import type { Offer } from "@/app/ofertas/types"
import { backend } from "@/lib/booking-server"
import { validPhoto } from "../../../../supabase/functions/_shared/listing-photo"
import { money, shortDate } from "../../../../supabase/functions/_shared/offer"
import { admin } from "../acceso"
import { Photos } from "./photos"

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

async function decide(form: FormData) {
  "use server"
  const client = await admin()
  const { error } = await client.rpc("offer_claim_decide", {
    target: form.get("id"),
    ok: form.get("ok") === "si",
  })
  if (error) throw Error("No se pudo resolver el pedido.")
  revalidatePath("/admin/ofertas")
}

type Claim = {
  id: string
  name: string
  whatsapp: string
  property: string
  propertyWhatsapp: string
  unit: string
}

async function savePhotos(form: FormData) {
  "use server"
  const client = await admin()
  const id = String(form.get("id"))
  const files = form.getAll("photo").filter((f): f is File => f instanceof File && f.size > 0)
  if (!/^[0-9a-f-]{36}$/.test(id) || !files.length || files.length > 4)
    throw Error("Elegí entre 1 y 4 fotos.")
  for (const file of files) if (!(await validPhoto(file))) throw Error("Revisá las fotos.")
  const bucket = backend().storage.from("property-photos")
  const urls: string[] = []
  for (const file of files) {
    const path = "avisos/" + crypto.randomUUID() + ".jpg"
    const { error } = await bucket.upload(path, file, { contentType: "image/jpeg" })
    if (error) throw Error("No se pudo subir la foto.")
    urls.push(bucket.getPublicUrl(path).data.publicUrl)
  }
  const { error } = await client.rpc("offer_photos", { target: id, urls })
  if (error) throw Error("No se pudieron guardar las fotos.")
  revalidatePath("/admin/ofertas")
}

export default async function Page() {
  const client = await admin()
  const { data, error } = await client.rpc("offer_moderate", { action: "list", target: null })
  if (error) throw Error("No se pudieron consultar las ofertas.")
  const rows = data as Offer[]
  const claims = ((await client.rpc("offer_claims")).data ?? []) as Claim[]
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
      <Link href="/admin">← Administración</Link>
      <h1 className="text-3xl font-bold">Fechas Libres</h1>
      <p>
        {rows.length} alojamientos · {rows.filter((r) => r.channel === "web").length} por la
        web · {rows.filter((r) => r.channel === "whatsapp").length} por WhatsApp
      </p>
      {claims.map((c) => (
        <form key={c.id} action={decide} className="grid gap-2 rounded-2xl border-2 p-4">
          <input type="hidden" name="id" value={c.id} />
          <p className="font-bold">Pide vincular su oferta</p>
          <p>
            Oferta: {c.name} · {c.whatsapp}
          </p>
          <p>
            Sistema: {c.property} ({c.unit}) · {c.propertyWhatsapp}
          </p>
          <div className="flex gap-2">
            <button name="ok" value="si" className="rounded-lg border px-4 py-2 font-semibold">
              Aprobar
            </button>
            <button name="ok" value="no" className="rounded-lg border px-4 py-2 font-semibold">
              Rechazar
            </button>
          </div>
        </form>
      ))}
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
          <Photos id={r.id} save={savePhotos} />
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
