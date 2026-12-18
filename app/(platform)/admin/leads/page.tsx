import Link from "next/link"
import { notFound } from "next/navigation"
import { admin } from "../acceso"
import { Form } from "./form"
import { Lista } from "./lista"
import { etapas, fecha, origenes, type Lead, type Etapa } from "@/lib/leads"
import "../admin.css"

export const metadata = {
  title: "Leads · Nos Quedamos",
  robots: { index: false, follow: false },
}
const path = "/admin/leads"
const field = "my-2 block w-full min-w-0 rounded-xl border bg-card p-3"
const campos = {
  nombre_contacto: "Nombre del contacto",
  nombre_alojamiento: "Alojamiento",
  whatsapp: "WhatsApp con código de país *",
  email: "Correo electrónico",
  localidad: "Localidad",
  cantidad_unidades: "Cantidad de unidades",
  usa_booking_airbnb: "¿Usa Booking o Airbnb?",
  codigo_referido: "Código de referido",
  proximo_seguimiento: "Próximo seguimiento",
}
type Db = Awaited<ReturnType<typeof admin>>
async function todas<T>(
  fetchPage: (start: number, end: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = []
  for (;;) {
    const { data, error } = await fetchPage(rows.length, rows.length + 499)
    if (error || !data) throw Error("No se pudo cargar el seguimiento.")
    rows.push(...data)
    if (data.length < 500) return rows
  }
}
async function ListaLeads({ db }: { db: Db }) {
  const rows = await todas<Lead>((a, b) =>
    db
      .from("lead_lista")
      .select("*")
      .order("ultimo_contacto", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  )
  return <Lista rows={rows} now={new Date().getTime()} />
}
async function Historia({ db, id }: { db: Db; id: string }) {
  const [mensajes, eventos] = await Promise.all([
    todas<{ id: string; autor: string; texto: string; created_at: string; direccion: string }>(
      (a, b) =>
        db
          .from("lead_mensajes")
          .select("id,autor,texto,created_at,direccion")
          .eq("lead_id", id)
          .order("created_at")
          .order("id")
          .range(a, b),
    ),
    todas<{
      id: string
      tipo: string
      created_at: string
      detalle: { antes: Etapa; despues: Etapa; activo: boolean; origen: string }
    }>((a, b) =>
      db
        .from("lead_eventos")
        .select("id,tipo,created_at,detalle")
        .eq("lead_id", id)
        .order("created_at", { ascending: false })
        .order("id")
        .range(a, b),
    ),
  ])
  return (
    <>
      <article>
        <h2>Conversación</h2>
        {!mensajes.length && <p>Todavía no hay mensajes.</p>}
        <ol className="mt-3 max-h-96 space-y-3 overflow-auto">
          {mensajes.map((m) => (
            <li
              key={m.id}
              className={
                "w-fit max-w-[90%] rounded-xl p-3 text-sm " +
                (m.direccion === "in" ? "bg-muted" : "ml-auto bg-primary/20")
              }
            >
              <strong>{m.autor === "fer" ? "Fer" : m.autor === "bot" ? "Bot" : "Lead"}</strong>{" "}
              · {fecha(m.created_at)}
              <div className="whitespace-pre-wrap">{m.texto}</div>
            </li>
          ))}
        </ol>
      </article>
      <article>
        <h2>Actividad</h2>
        <ol className="mt-3 space-y-3 border-l pl-3 text-sm">
          {eventos.map(({ id, tipo, detalle: d, created_at }) => (
            <li key={id}>
              <time className="block text-muted-foreground">{fecha(created_at)}</time>
              {tipo === "etapa"
                ? etapas[d.antes] + " → " + etapas[d.despues]
                : tipo === "alta"
                  ? "Alta · " + d.origen
                  : tipo === "bot"
                    ? d.activo
                      ? "Bot reactivado"
                      : "Bot pausado"
                    : tipo}
            </li>
          ))}
        </ol>
      </article>
    </>
  )
}
async function Ficha({ db, id, ok }: { db: Db; id: string; ok: boolean }) {
  const nuevo = id === "nuevo"
  if (!nuevo && !/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound()
  const { data: l, error } = nuevo
    ? { data: null, error: null }
    : await db.from("leads").select("*").eq("id", id).maybeSingle()
  if (error) throw Error("No se pudo leer la ficha.")
  if (!nuevo && !l) notFound()
  const sites = await todas<{ id: string; name: string }>((a, b) =>
    db.from("properties").select("id,name").order("name").order("id").range(a, b),
  )
  return (
    <>
      <h1>
        {nuevo ? "Nuevo lead" : l.nombre_alojamiento || l.nombre_contacto || "Ficha del lead"}
      </h1>
      {ok && <p role="status">Cambios guardados.</p>}
      {l && (
        <article>
          <h2>{etapas[l.etapa as Etapa]}</h2>
          <p>
            {l.whatsapp} · Último contacto {fecha(l.ultimo_contacto)}
          </p>
          {l.trial_inicio && (
            <p>
              Prueba del {fecha(l.trial_inicio)} al {fecha(l.trial_fin)}
            </p>
          )}
          {l.motivo_perdida && <p>Motivo de pérdida · {l.motivo_perdida}</p>}
          {!l.bot_baja && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={"https://wa.me/" + l.whatsapp.slice(1)}
              className="inline-block py-2 underline"
            >
              Abrir en WhatsApp ↗
            </a>
          )}
          <div className="flex flex-wrap gap-x-3">
            {!["cliente", "prueba_activa", "por_vencer"].includes(l.etapa) && (
              <Form id={id} op="etapa" label="Iniciar prueba">
                <input type="hidden" name="etapa" value="prueba_activa" />
              </Form>
            )}
            {l.bot_baja ? (
              <p>Baja solicitada · Contacto bloqueado</p>
            ) : (
              <>
                <Form id={id} op="bot" label={l.bot_activo ? "Pausar bot" : "Reactivar bot"}>
                  <input type="hidden" name="activar" value={l.bot_activo ? "no" : "si"} />
                </Form>
                {l.bot_pausa && <p>Pausa hasta {fecha(l.bot_pausa)}</p>}
              </>
            )}
          </div>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Form key={l.etapa} id={id} op="etapa" label="Cambiar etapa">
              <label>
                Etapa
                <select className={field} name="etapa" required defaultValue="">
                  <option value="">Elegí una etapa</option>
                  {Object.entries(etapas)
                    .filter(
                      ([k]) =>
                        k !== l.etapa &&
                        k !== "perdido" &&
                        k !== "prueba_activa" &&
                        (k !== "por_vencer" || l.trial_fin),
                    )
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </select>
              </label>
            </Form>
            {l.etapa !== "perdido" && (
              <Form id={id} op="perder" label="Marcar perdido">
                <label>
                  Motivo de pérdida
                  <input name="motivo" required maxLength={500} />
                </label>
              </Form>
            )}
          </div>
        </article>
      )}
      <article>
        <h2>Datos de contacto y seguimiento</h2>
        <Form op="datos" id={l?.id} label={nuevo ? "Crear lead" : "Guardar datos"}>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {Object.entries(campos).map(([k, v]) => (
              <label key={k}>
                {v}
                <input
                  name={k}
                  defaultValue={l?.[k] ?? ""}
                  type={
                    k === "email"
                      ? "email"
                      : k === "cantidad_unidades"
                        ? "number"
                        : k === "proximo_seguimiento"
                          ? "date"
                          : k === "whatsapp"
                            ? "tel"
                            : "text"
                  }
                  required={k === "whatsapp"}
                  placeholder={k === "whatsapp" ? "+54 9 …" : undefined}
                  min={k === "cantidad_unidades" ? 1 : undefined}
                  maxLength={254}
                />
              </label>
            ))}
            <label>
              Origen
              <select className={field} name="origen" defaultValue={l?.origen ?? "manual"}>
                {origenes.map((o) => (
                  <option key={o} value={o}>
                    {o[0].toUpperCase() + o.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Vincular alojamiento
              <select name="property_id" className={field} defaultValue={l?.property_id ?? ""}>
                <option value="">Sin vincular</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Notas
            <textarea
              className={field}
              name="notas"
              rows={3}
              maxLength={3000}
              defaultValue={l?.notas ?? ""}
            />
          </label>
        </Form>
      </article>
      {l && <Historia db={db} id={id} />}
    </>
  )
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; ok?: string }>
}) {
  const db = await admin()
  const { id, ok } = await searchParams
  return (
    <main className="platform">
      <Link className="inline-block py-3" href={id ? path : "/admin"}>
        ← {id ? "Todos los leads" : "Administración"}
      </Link>
      {id ? <Ficha db={db} id={id} ok={ok === "1"} /> : <ListaLeads db={db} />}
    </main>
  )
}
