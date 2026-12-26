import Link from "next/link"
import { Access } from "@/components/auth/access"
import { Shell } from "@/components/shell"
import { Button } from "@/components/ui/button"
import { serverClient } from "@/lib/supabase/server"
import { listTemplates, waConfig, type Template } from "@/lib/whatsapp-cloud"
import { create, send } from "./actions"
import "../admin.css"

export const metadata = { title: "WhatsApp · Nos Quedamos", robots: { index: false } }

// Textos en dos idiomas: estas pantallas se graban para la revisión de Meta.
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  const client = await serverClient(true)
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    return (
      <Shell>
        <Access path="/admin" />
      </Shell>
    )
  const q = await searchParams
  const config = waConfig(process.env)
  let templates: Template[] = []
  let failure = ""
  if (config)
    try {
      templates = await listTemplates(config)
    } catch (error) {
      failure = error instanceof Error ? error.message : "Error"
    }
  return (
    <main className="platform">
      <Link href="/admin">← Volver</Link>
      <h1>WhatsApp Business</h1>
      {!config && (
        <p role="alert">
          Faltan las claves WA_OMNI_TOKEN, WA_OMNI_PHONE_ID y WA_OMNI_WABA_ID en Cloudflare.
        </p>
      )}
      {q.ok && (
        <p role="status">
          {q.ok === "sent"
            ? "Mensaje enviado / Message sent"
            : "Plantilla creada / Template created"}
        </p>
      )}
      {(q.error || failure) && <p role="alert">{q.error || failure}</p>}
      <article>
        <h2>Enviar mensaje / Send message</h2>
        <form action={send}>
          <label>
            Número con código de país / Phone number
            <input name="to" type="tel" inputMode="tel" required placeholder="54 9 ..." />
          </label>
          <label>
            Mensaje / Message
            <textarea className="block w-full rounded-lg border p-3" name="text" rows={3} />
          </label>
          <p>Vacío envía la plantilla hello_world. / Leave empty to send hello_world.</p>
          <Button disabled={!config}>Enviar / Send</Button>
        </form>
      </article>
      <article>
        <h2>Crear plantilla / Create template</h2>
        <form action={create}>
          <label>
            Nombre / Name
            <input name="name" required pattern="[a-z0-9_]+" placeholder="aviso_de_llegada" />
          </label>
          <label>
            Idioma / Language
            <select className="my-2 block w-full rounded-lg border p-2" name="language">
              <option value="es_AR">Español (AR)</option>
              <option value="en_US">English (US)</option>
            </select>
          </label>
          <label>
            Texto / Body
            <textarea
              className="block w-full rounded-lg border p-3"
              name="text"
              rows={3}
              maxLength={1024}
              required
            />
          </label>
          <Button disabled={!config}>Crear plantilla / Create</Button>
        </form>
      </article>
      <article>
        <h2>Plantillas / Templates</h2>
        {templates.length === 0 && <p>Todavía no hay plantillas. / No templates yet.</p>}
        {templates.map((t) => (
          <p key={t.name + t.language}>
            <strong>{t.name}</strong> · {t.language} · {t.category} · {t.status}
          </p>
        ))}
      </article>
    </main>
  )
}
