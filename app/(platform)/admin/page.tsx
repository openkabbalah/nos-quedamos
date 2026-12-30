import { localDate, timeZone } from "@/lib/dates"
import Link from "next/link"
import { Shell } from "@/components/shell"
import { Access } from "@/components/auth/access"
import { serverClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { signOut } from "@/app/auth/actions"
import { money, type CalendarData } from "@/lib/panel"
import { manage } from "./actions"
import { appUrl } from "@/lib/supabase/config"
import { Copy } from "./copy"
import "./admin.css"

function ReferralFields({ request, code }: { request?: string; code?: string }) {
  return (
    <>
      <input type="hidden" name="request" value={request ?? ""} />
      <label>
        Código de referido
        <input name="ref" defaultValue={code} readOnly={!!request} />
      </label>
      <label>
        Titular
        <input name="holder" />
      </label>
      <label>
        CUIT
        <input name="cuit" inputMode="numeric" />
      </label>
    </>
  )
}
function Addon({ checked = false }: { checked?: boolean }) {
  return (
    <label>
      <input type="checkbox" name="addon" defaultChecked={checked} /> Plan Pro · $79.000 por
      mes ($55.300 fundadores). Sin tildar: Base · $49.000 ($34.300 fundadores)
    </label>
  )
}
type Demo = { id: string; name: string; token: string; phone: string | null; days: number }

type Site = {
  id: string
  name: string
  slug: string
  plan: string
  email: string
  addon: boolean
  upgrade: string | null
  founder: number | null
  founderUntil: string
  monthly: string
  status: string
  until: string
  url: string
  units: number
  team: number
  reservations: number
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    auth?: string
    request?: string
    result?: string
    view?: string
    reason?: string
  }>
}) {
  const q = await searchParams
  const client = await serverClient(true)
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    return (
      <Shell>
        <Access path="/admin" notice={q.auth} />
      </Shell>
    )
  const { data: inbox } = await client.rpc("referral_admin", { op: "inbox", payload: {} })
  const pending = q.request
    ? (
        await client.rpc("referral_dashboard", { scope: "admin", p: null })
      ).data?.requests.find((r: { id: string }) => r.id === q.request)
    : null
  if (q.view && q.reason) {
    const { data, error } = await client.rpc("platform_admin", {
      op: "view",
      p: q.view,
      payload: { reason: q.reason },
    })
    if (error) throw Error("No se pudo auditar el acceso")
    const calendar: CalendarData = data.calendar
    return (
      <main className="platform">
        <Link href="/admin">← Salir del modo soporte</Link>
        <h1>Ver como · {data.name}</h1>
        <p>Solo lectura · Acceso registrado · Próximos 30 días</p>
        {calendar.units.map((u) => (
          <article key={u.id}>
            <h2>{u.name}</h2>
            {calendar.bookings
              .filter((b) => b.unit === u.id)
              .map((b) => (
                <p key={b.id}>
                  {b.start} — {b.end} · {b.name} · {b.code}
                </p>
              ))}
            {calendar.blocks
              .filter((b) => b.unit === u.id)
              .map((b) => (
                <p key={b.id}>
                  {b.start} — {b.end} · {b.reason}
                </p>
              ))}
          </article>
        ))}
      </main>
    )
  }
  const { data, error } = await client.rpc("platform_admin", {
    op: "list",
    p: null,
    payload: {},
  })
  const { data: demos, error: failure } = await client.rpc("platform_admin", {
    op: "demos",
    p: null,
    payload: {},
  })
  const { count: problemas, error: errorAuditoria } = await client
    .from("auditoria_reservas")
    .select("codigo", { count: "exact", head: true })
  if (error || failure) throw Error("No se pudo cargar la plataforma")
  return (
    <main className="platform">
      <header className="flex flex-wrap justify-between gap-3">
        <h1>Alojamientos</h1>
        <Link
          prefetch={false}
          className="font-semibold text-link underline"
          href="/admin/whatsapp"
        >
          WhatsApp
        </Link>
        <Link
          prefetch={false}
          className="font-semibold text-link underline"
          href="/admin/auditoria"
        >
          Auditoría{errorAuditoria ? " · Sin datos" : problemas ? " · " + problemas : ""}
        </Link>
        <Link className="font-semibold text-link underline" href="/admin/ofertas">
          Fechas Libres
        </Link>
        <Link className="font-semibold text-link underline" href="/admin/avisos">
          Avisos gratuitos
        </Link>
        <Link className="font-semibold text-link underline" href="/admin/leads">
          Leads
        </Link>
        <Link className="font-semibold text-link underline" href="/admin/embajadores">
          Referidos y embajadores {inbox > 0 && "· " + inbox + " solicitudes nuevas"}
        </Link>
        <Link className="inline-block p-2 text-sm underline" href="/auth/cuenta?next=/admin">
          Cambiar contraseña
        </Link>
        <form action={signOut}>
          <input type="hidden" name="next" value="/admin" />
          <Button variant="outline">Cerrar sesión</Button>
        </form>
      </header>
      {q.result && (
        <p role="status">
          {q.result === "ok"
            ? "Operación completada."
            : q.result === "pending"
              ? "Alojamiento creado. Reintentá la invitación."
              : "No se completó la operación. Revisá los datos, duplicados y disponibilidad del servicio."}
        </p>
      )}
      <section className="mt-6">
        <h2>Demos · {demos.rows.length}</h2>
        <p>
          Fundadores · {demos.founders}/30 asignados. Los primeros 30 pagan de por vida
          $34.300. Abono regular $49.000 por mes.
        </p>
        <details>
          <summary>Preparar demo</summary>
          <form action={manage}>
            <label>
              Datos del alojamiento en JSON
              <textarea
                className="block w-full border p-3 font-mono"
                required
                rows={8}
                name="payload"
              />
            </label>
            <Button name="op" value="demo">
              Crear demo e importar fotos
            </Button>
          </form>
        </details>
        {demos.rows.map((d: Demo) => {
          const url = appUrl + "/vista/" + d.token
          return (
            <article key={d.id}>
              <h2>{d.name}</h2>
              <p>{d.days} días restantes</p>
              <div className="flex flex-wrap items-center gap-3">
                <a href={url} target="_blank" rel="noreferrer">
                  {url}
                </a>
                <Copy url={url} />
                <form action={manage}>
                  <input type="hidden" name="token" value={d.token} />
                  <Button variant="outline" name="op" value="photos">
                    Importar fotos externas
                  </Button>
                </form>
              </div>
              <form action={manage} className="grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="p" value={d.id} />
                <label>
                  Correo del dueño
                  <input required type="email" name="email" defaultValue={pending?.email} />
                </label>
                <label>
                  WhatsApp para reservas
                  <input required type="tel" name="phone" defaultValue={d.phone ?? ""} />
                </label>
                <ReferralFields request={pending?.id} code={pending?.code} />
                <Addon />
                <Button name="op" value="activate">
                  Activar
                </Button>
              </form>
              <form action={manage} className="flex flex-wrap items-center gap-3">
                <input type="hidden" name="p" value={d.id} />
                <label>
                  <input type="checkbox" required name="confirm" /> Confirmo borrar la demo y
                  sus fotos
                </label>
                <Button variant="outline" name="op" value="delete-demo">
                  Eliminar
                </Button>
              </form>
            </article>
          )
        })}
      </section>
      <details open={pending ? true : undefined}>
        <summary>+ Nuevo alojamiento</summary>
        <form action={manage} className="grid gap-3 sm:grid-cols-2">
          {[
            ["name", "Nombre"],
            ["slug", "Enlace público"],
            ["location", "Ubicación"],
            ["email", "Correo del dueño"],
            ["plan", "Plan"],
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input
                name={k}
                defaultValue={
                  k === "email" ? pending?.email : k === "name" ? pending?.name : undefined
                }
                required
                type={k === "email" ? "email" : "text"}
              />
            </label>
          ))}
          <ReferralFields request={pending?.id} code={pending?.code} />
          <Addon />
          <label>
            Unidades CSV opcional
            <input type="file" name="csv" accept=".csv" />
            unit,type,capacity,price
          </label>
          <Button name="op" value="create">
            Crear e invitar
          </Button>
        </form>
      </details>
      {(data as Site[]).map((s) => (
        <article key={s.id}>
          <div className="flex flex-wrap justify-between gap-2">
            <h2>{s.name}</h2>
            <strong className={s.status === "expired" ? "text-destructive" : "text-link"}>
              {s.status === "expired"
                ? "Vencido · solo lectura"
                : s.status === "active"
                  ? "Activo"
                  : "Prueba"}{" "}
              · {s.until ? localDate(new Date(s.until)) : "Sin vencimiento"}
            </strong>
          </div>
          <p>
            /{s.slug} · {s.addon ? "Pro" : "Base"} ·{" "}
            {s.monthly ? money(s.monthly) : "Sin importe"} · {s.email}
          </p>
          {s.upgrade && !s.addon && (
            <p className="font-semibold text-pending">
              Pidió pasarse a Pro el{" "}
              {new Date(s.upgrade).toLocaleDateString("es-AR", { timeZone })}
            </p>
          )}
          <p>
            {s.founder && <>Fundador #{s.founder} · 30% de descuento de por vida · </>}
            {s.units} unidades · {s.team} integrantes · {s.reservations} reservas en 30 días
          </p>
          <form action={manage} className="flex flex-wrap gap-2">
            <input type="hidden" name="p" value={s.id} />
            {s.email && (
              <Button variant="outline" name="op" value="invite">
                Reenviar invitación
              </Button>
            )}
            {s.url ? (
              <a href={s.url} target="_blank" rel="noreferrer">
                Enlace de suscripción ↗
              </a>
            ) : (
              s.monthly && (
                <Button name="op" value="subscribe">
                  Generar enlace de Mercado Pago
                </Button>
              )
            )}
          </form>
          {!s.url && (
            <details>
              <summary>Configurar plan y titular</summary>
              <form action={manage}>
                <input type="hidden" name="p" value={s.id} />
                <label>
                  Correo del dueño
                  <input name="email" type="email" required defaultValue={s.email ?? ""} />
                </label>
                <label>
                  Plan
                  <input required name="plan" defaultValue={s.plan} />
                </label>
                <Addon checked={s.addon} />
                <Button name="op" value="configure">
                  Guardar plan
                </Button>
              </form>
            </details>
          )}
          <details>
            <summary>Ver como · soporte</summary>
            <form action="/admin">
              <input type="hidden" name="view" value={s.id} />
              <label>
                Motivo o número de caso
                <input required name="reason" maxLength={150} />
              </label>
              <Button>Abrir calendario auditado</Button>
            </form>
          </details>
          <details>
            <summary>Importar reservas</summary>
            <form action={manage}>
              <input type="hidden" name="p" value={s.id} />
              <a href="/reservas.csv" download>
                Descargar plantilla CSV
              </a>
              <input required type="file" name="csv" accept=".csv" />
              <label>
                <input type="checkbox" required /> Revisé las fechas, unidades e importes para{" "}
                {s.name}
              </label>
              <Button name="op" value="import">
                Importar reservas
              </Button>
            </form>
          </details>
        </article>
      ))}
    </main>
  )
}
