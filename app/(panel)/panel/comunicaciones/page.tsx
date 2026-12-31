import { Help, WithHelp } from "@/components/panel/help"
import Link from "next/link"
import { owner } from "@/lib/payments-server"
import { notFound, redirect } from "next/navigation"
import { cookies } from "next/headers"
import { Button } from "@/components/ui/button"

async function connect(property: string) {
  "use server"
  const session = await owner(property)
  const id = process.env.MP_CLIENT_ID
  const app = process.env.NEXT_PUBLIC_APP_URL
  if (!session || !id || !app) throw Error("No se pudo iniciar la conexión")
  const state = crypto.randomUUID()
  const verifier = crypto.randomUUID() + crypto.randomUUID()
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))
  const challenge = Buffer.from(hash).toString("base64url")
  const jar = await cookies()
  jar.set("mp_oauth", JSON.stringify({ property, state, user: session.user.id, verifier }), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/panel/mp/callback",
  })
  const params = new URLSearchParams({
    client_id: id,
    state,
    response_type: "code",
    platform_id: "mp",
    redirect_uri: app + "/panel/mp/callback",
    code_challenge: challenge,
    code_challenge_method: "S256",
  })
  redirect("https://auth.mercadopago.com.ar/authorization?" + params)
}
async function save(property: string, id: string, form: FormData) {
  "use server"
  const session = await owner(property)
  const body = String(form.get("body") ?? "").trim()
  if (!session || !body || body.length > 4000) throw Error("Plantilla inválida")
  const { error } = await session.client
    .from("message_templates")
    .update({ body })
    .eq("property_id", property)
    .eq("id", id)
    .select("id")
    .single()
  if (error) throw Error("No se pudo guardar")
  redirect("/panel/comunicaciones?p=" + property + "&saved=1")
}
async function saveReview(p: string, f: FormData) {
  "use server"
  const session = await owner(p)
  if (!session) notFound()
  const url = new URL(String(f.get("url")))
  if (
    url.protocol !== "https:" ||
    !/(^|\.)(google\.com|g\.page|google\.com\.ar|goo\.gl)$/.test(url.hostname)
  )
    throw Error("Ingresá un enlace de Google")
  const { error } = await session.client
    .from("properties")
    .update({ review_url: url.href })
    .eq("id", p)
  if (error) throw Error("No se pudo guardar")
  redirect("/panel/comunicaciones?p=" + p)
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ p: string; saved?: string; error?: string }>
}) {
  const { p, saved, error } = await searchParams
  const session = await owner(p)
  if (!session) notFound()
  const { data, error: failure } = await session.client
    .from("message_templates")
    .select("id,event,channel,body")
    .eq("property_id", p)
    .order("channel")
    .order("event")
  if (failure) throw Error("No pudimos cargar los mensajes")
  const { data: account } = await session.client
    .from("mp_accounts")
    .select("property_id")
    .eq("property_id", p)
    .maybeSingle()
  const { data: property } = await session.client
    .from("properties")
    .select("name,review_url,slug")
    .eq("id", p)
    .single()
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-4">
      <Link className="underline" href="/panel">
        Volver al panel
      </Link>
      <h1>{property?.name} · Cobros y mensajes</h1>
      {error && <p role="alert">No se pudo conectar Mercado Pago. Volvé a intentarlo.</p>}
      <form action={connect.bind(null, p)} className="flex items-center gap-2">
        <Button>{account ? "Reconectar Mercado Pago" : "Conectar Mercado Pago"}</Button>
        <Help topic="mp.connect" />
      </form>
      <form action={saveReview.bind(null, p)}>
        <WithHelp topic="mp.review">
          <label>
            Reseñas en Google
            <input
              type="url"
              className="block w-full border p-2"
              required
              name="url"
              defaultValue={property?.review_url ?? ""}
            />
          </label>
        </WithHelp>
        <Button>Guardar enlace</Button>
      </form>
      <WithHelp topic="mp.search">
        <details>
          <summary>Insertá el buscador en tu web</summary>
          <code className="break-all">
            {'<script src="' +
              process.env.NEXT_PUBLIC_APP_URL +
              "/" +
              property?.slug +
              '/buscador.js"></script>'}
          </code>
        </details>
      </WithHelp>
      <p>Variables disponibles</p>
      <p className="break-words text-sm">
        {
          "{nombre} {codigo} {alojamiento} {fecha_ingreso} {fecha_salida} {hora_ingreso} {hora_salida} {total} {sena} {saldo} {ubicacion} {whatsapp} {politicas} {banco} {transferencia}"
        }
      </p>
      {saved && <p role="status">Plantilla guardada.</p>}
      {data.map((t) => (
        <details key={t.id} className="rounded-lg border bg-white p-3">
          <summary className="cursor-pointer">
            {t.channel === "email" ? "Correo" : "WhatsApp"} · {t.event}
          </summary>
          <form action={save.bind(null, p, t.id)}>
            <textarea
              aria-label={t.event}
              className="my-2 w-full rounded border p-2"
              rows={5}
              name="body"
              required
              maxLength={4000}
              defaultValue={t.body}
            />
            <Button>Guardar plantilla</Button>
          </form>
        </details>
      ))}
    </main>
  )
}
