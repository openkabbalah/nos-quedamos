import Link from "next/link"
import { serverClient } from "@/lib/supabase/server"
import { Access } from "@/components/auth/access"
import { Button } from "@/components/ui/button"
import { appUrl } from "@/lib/supabase/config"
import { signOut } from "@/app/auth/actions"
import { Copy } from "@/app/(platform)/admin/copy"
import { money, labels, total, type Dashboard, type Entry } from "@/lib/referrals"
import { pesos } from "@/lib/money"

export const shell =
  "mx-auto max-w-5xl space-y-7 px-4 py-10 break-words [&_h1]:text-3xl [&_h2]:mb-4 [&_h2]:text-xl [&_section]:rounded-2xl [&_section]:border [&_section]:bg-card [&_section]:p-5 [&_a]:underline [&_input]:max-w-full [&_input]:rounded-lg [&_input]:border [&_input]:p-2 [&_select]:max-w-full [&_select]:rounded-lg [&_select]:border [&_select]:p-2"
export function Grid({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return rows.length ? (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3">
        <thead className="bg-secondary">
          <tr>
            {head.map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b">
              {row.map((x, j) => (
                <td key={j}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="text-muted-foreground">Todavía no hay movimientos.</p>
  )
}
type Notice = {
  slug: string
  name: string
  locality: string
  status: string
  code: string
  plan: string | null
}
const noticeStatus: Record<string, string> = {
  pendiente: "En revisión",
  publicado: "Publicado",
  rechazado: "No aprobado",
  baja: "Dado de baja",
}
function Publish({ code }: { code: string }) {
  const url = appUrl + "/alojamientos/publicar?ref=" + code
  const text = "Publicá gratis tu alojamiento en el directorio de Nos Quedamos: " + url
  return (
    <div className="space-y-2 rounded-xl bg-secondary p-3">
      <p className="font-semibold">Link para publicar gratis en el directorio</p>
      <p className="break-all">{url}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Copy url={url} />
        <a href={"https://wa.me/?text=" + encodeURIComponent(text)}>Compartir por WhatsApp</a>
      </div>
    </div>
  )
}
export function Receipts({ data }: { data: Dashboard }) {
  return (
    <section>
      <h2>Comprobantes internos de abono</h2>
      <Grid
        head={[
          "Período",
          "Alojamiento",
          "Abono",
          "Descuento",
          "Bonificación por referidos",
          "Neto",
        ]}
        rows={data.receipts.map((r) => [
          r.period,
          r.name,
          money(r.gross),
          money(r.discount),
          money(r.credit),
          money(r.net),
        ])}
      />
    </section>
  )
}
export function History({
  entries,
  settle,
}: {
  entries: Entry[]
  settle?: (e: Entry) => React.ReactNode
}) {
  return (
    <Grid
      head={[
        "Mes",
        "Código",
        "Alojamiento",
        "Concepto",
        "Importe",
        "Estado",
        "Fecha",
        ...(settle ? ["Liquidación"] : []),
      ]}
      rows={entries.map((l) => [
        l.period,
        l.code,
        l.name,
        l.kind === "cash" ? "Efectivo" : "Crédito",
        money(l.amount),
        labels[l.status],
        l.paid_at
          ? new Date(l.paid_at).toLocaleDateString("es-AR", {
              timeZone: "America/Argentina/Cordoba",
            })
          : "—",
        ...(settle ? [settle(l)] : []),
      ])}
    />
  )
}
export async function ReferralDashboard({
  owner = false,
  property,
  notice,
}: {
  owner?: boolean
  property?: string
  notice?: string
}) {
  const client = await serverClient(true)
  const path = owner ? "/panel" : "/embajador"
  const user = client && (await client.auth.getUser()).data.user
  if (!user || !client) return <Access path={path} notice={notice} />
  const properties: { id: string; name: string; role: string }[] = owner
    ? ((await client.rpc("panel_properties")).data ?? [])
    : []
  const owned = properties.filter((x) => x.role === "owner")
  const { data, error } = await client.rpc("referral_dashboard", {
    scope: owner ? "owner" : "ambassador",
    p: owner ? (property ?? owned[0]?.id ?? null) : null,
  })
  if (error || !data) return <Access path={path} />
  const d: Dashboard = data
  // Se consulta después: el panel vincula la cuenta del embajador en la primera visita.
  const notices: Notice[] = owner ? [] : ((await client.rpc("referral_listings")).data ?? [])
  const month = total(d.ledger.filter((l) => l.period === d.month))
  const own = BigInt(d.own ?? 0)
  const covered = own ? Number((month * 10000n) / own) / 100 : 0
  return (
    <main className={shell}>
      <header className="flex flex-wrap justify-between gap-4">
        <h1>{owner ? "Referidos · " + d.name : "Panel de embajador"}</h1>
        {owner ? (
          <Link href="/panel">Volver al panel</Link>
        ) : (
          <form action={signOut}>
            <Link
              className="inline-block p-2 text-sm underline"
              href="/auth/cuenta?next=/embajador"
            >
              Cambiar contraseña
            </Link>
            <input type="hidden" name="next" value={path} />
            <Button variant="outline">Cerrar sesión</Button>
          </form>
        )}
      </header>
      {owned.length > 1 && (
        <nav className="flex flex-wrap gap-4">
          {owned.map((x) => (
            <a key={x.id} href={"/panel/referidos?p=" + x.id}>
              {x.name}
            </a>
          ))}
        </nav>
      )}
      <section>
        <h2>{owner ? "Recomendá Nos Quedamos" : "Tus links y códigos"}</h2>
        {d.codes.length === 0 && <p>Tu código está pendiente de asignación.</p>}
        {d.codes.map((c) => {
          const url = appUrl + "/?ref=" + c.code
          const text =
            "Te recomiendo Nos Quedamos. Si te sumás con mi código " +
            c.code +
            (c.commission_pct
              ? owner
                ? ", recibo crédito en mi abono. "
                : ", recibo una comisión. "
              : ". ") +
            url
          return (
            <div key={c.id} className="space-y-3 border-t py-4">
              <strong>
                {c.code} · {c.commission_pct}% {c.active ? "" : "· Inactivo"}
              </strong>
              {c.active && (
                <>
                  <p className="break-all">{url}</p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Copy url={c.code} label="Copiar código" />
                    <Copy url={url} />
                    <a href={"https://wa.me/?text=" + encodeURIComponent(text)}>
                      Compartir por WhatsApp
                    </a>
                  </div>
                  {!owner && <Publish code={c.code} />}
                </>
              )}
            </div>
          )
        })}
      </section>
      {owner ? (
        <section>
          <h2>Tu abono está cubierto al {covered.toLocaleString("es-AR")}%</h2>
          <progress
            className="w-full accent-primary"
            max="100"
            value={covered}
            aria-label="Cobertura del abono"
          />
          <p>
            {pesos(month)} de {money(d.own)} · {d.month}
          </p>
          <p className="mt-3">
            Los abonos netos pagados este mes generan una bonificación para el mes siguiente,
            con un tope del {d.cap}% de tu abono. No se acumula ni se paga en efectivo.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Comisiones · " + d.month, month],
            ["Acumulado", total(d.ledger)],
            ["Pendiente de cobro", total(d.ledger.filter((x) => x.status === "pending"))],
            ["Pagado", total(d.ledger.filter((x) => x.status === "paid"))],
          ].map(([key, value]) => (
            <section key={String(key)}>
              <p className="text-sm">{key}</p>
              <strong className="text-lg">{pesos(BigInt(value))}</strong>
            </section>
          ))}
        </div>
      )}
      {!owner && (
        <section>
          <h2>Liquidaciones por mes de abono</h2>
          <Grid
            head={["Mes", "Cobrado", "Pendiente"]}
            rows={[...new Set(d.ledger.map((l) => l.period))].map((period) => {
              const rows = d.ledger.filter((l) => l.period === period)
              return [
                period,
                pesos(total(rows.filter((l) => l.status === "paid"))),
                pesos(total(rows.filter((l) => l.status === "pending"))),
              ]
            })}
          />
        </section>
      )}
      {!owner && (
        <section>
          <h2>Avisos en el directorio gratuito · {notices.length}</h2>
          {notices.length ? (
            <Grid
              head={["Alojamiento", "Localidad", "Aviso", "Sistema de reservas"]}
              rows={notices.map((n) => [
                n.status === "publicado" ? (
                  <Link key={n.slug} href={"/alojamientos/aviso/" + n.slug}>
                    {n.name}
                  </Link>
                ) : (
                  n.name
                ),
                n.locality,
                noticeStatus[n.status] ?? n.status,
                n.plan ?? "—",
              ])}
            />
          ) : (
            <p>Todavía no se publicó ningún alojamiento con tu link.</p>
          )}
        </section>
      )}
      <section>
        <h2>
          Alojamientos referidos · {d.referrals.filter((r) => r.status === "Activo").length}{" "}
          activos
        </h2>
        <Grid
          head={[
            "Alojamiento",
            "Estado",
            "Código",
            ...(owner ? ["Abono neto", "Crédito del mes"] : []),
          ]}
          rows={d.referrals.map((r) => [
            r.name,
            r.status,
            r.code,
            ...(owner ? [money(r.fee), money(r.earned)] : []),
          ])}
        />
      </section>
      <section>
        <h2>Historial</h2>
        <History entries={d.ledger} />
      </section>
      {owner && <Receipts data={d} />}
    </main>
  )
}
