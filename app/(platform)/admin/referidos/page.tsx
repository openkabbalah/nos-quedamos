import { questions, type Answers } from "@/lib/intake"
import Link from "next/link"
import { redirect } from "next/navigation"
import { serverClient } from "@/lib/supabase/server"
import { backend } from "@/lib/booking-server"
import { appUrl } from "@/lib/supabase/config"
import { Grid, History, Receipts, shell } from "@/components/referrals/dashboard"
import { Button } from "@/components/ui/button"
import { money, total, type AdminData, type Code } from "@/lib/referrals"

const path = "/admin/embajadores"
async function change(form: FormData) {
  "use server"
  const client = await serverClient()
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  const op = String(form.get("op"))
  let status = "ok"
  if (op !== "invite") {
    const { error } = await client.rpc("referral_admin", {
      op,
      payload: Object.fromEntries(form),
    })
    if (error) redirect(path + "?result=error")
  }
  if (op === "ambassador" || op === "invite") {
    const { data } = await client.rpc("referral_dashboard", { scope: "admin", p: null })
    const email = (data as AdminData)?.ambassadors.find(
      (a) => a.active && a.email && a.email === String(form.get("email")).trim().toLowerCase(),
    )?.email
    if (!email) redirect(path + "?result=error")
    const auth = backend().auth
    const redirectTo = appUrl + "/auth/invitacion?next=/embajador"
    try {
      const { error } = await auth.admin.inviteUserByEmail(email, { redirectTo })
      if (
        error &&
        (
          await auth.signInWithOtp({
            email,
            options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
          })
        ).error
      )
        status = "invite"
    } catch {
      status = "invite"
    }
  }
  redirect(
    path +
      "?result=" +
      status +
      (op === "pay" ? "&month=" + encodeURIComponent(String(form.get("month"))) : ""),
  )
}

function Hidden({ id }: { id: string }) {
  return <input type="hidden" name="id" value={id} />
}
function Save({ op, children }: { op: string; children: React.ReactNode }) {
  return (
    <Button name="op" value={op}>
      {children}
    </Button>
  )
}
const fields = "grid gap-3 sm:grid-cols-2 [&_label]:grid [&_label]:gap-1"
function Benefits({ code, rate }: { code?: Code; rate: number }) {
  return (
    <>
      <label>
        Comisión %
        <input
          name="commission"
          type="number"
          step=".01"
          min="0"
          max="100"
          required={!!code}
          placeholder={rate + " · institucional 0"}
          defaultValue={code?.commission_pct}
        />
      </label>
      <label>
        Descuento %
        <input
          name="discount"
          type="number"
          step=".01"
          min="0"
          max="100"
          required
          defaultValue={code?.referred_discount_pct ?? 0}
        />
      </label>
      <label>
        Días de prueba
        <input
          name="days"
          type="number"
          min="1"
          max="365"
          placeholder="Estándar"
          defaultValue={code?.referred_trial_days ?? ""}
        />
      </label>
    </>
  )
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ result?: string; month?: string }>
}) {
  const client = await serverClient(true)
  if (!client || (await client.auth.getUser()).data.user?.app_metadata.role !== "superadmin")
    redirect("/admin")
  const { data, error } = await client.rpc("referral_dashboard", { scope: "admin", p: null })
  if (error) throw Error("No se pudieron cargar los referidos")
  const d: AdminData = data
  const q = await searchParams
  const m = q.month || d.month
  const rate = d.config.commission_pct
  const monthly = d.ledger.filter((l) => l.period === m)
  const cash = monthly.filter((l) => l.kind === "cash")

  return (
    <main className={shell}>
      <header className="flex flex-wrap justify-between">
        <h1>Referidos y embajadores</h1>
        <Link href="/admin">Volver a administración</Link>
      </header>
      {q.result && (
        <p role="status">
          {q.result === "ok"
            ? "Cambios guardados."
            : q.result === "invite"
              ? "Se guardó el alta. Reintentá la invitación."
              : "Revisá los datos, el código y los permisos."}
        </p>
      )}
      <section>
        <h2>Solicitudes de alojamiento</h2>
        <Grid
          head={["Alojamiento", "Email", "WhatsApp", "Código", "Respuestas", "Alta"]}
          rows={d.requests.map((r) => [
            r.name,
            r.email,
            r.phone,
            r.code ?? "Sin código",
            r.answers ? (
              <details key="answers" className="min-w-40">
                <summary className="cursor-pointer underline">Ver respuestas</summary>
                <dl>
                  {(Object.keys(questions) as (keyof Answers)[]).map((k) => (
                    <div key={k}>
                      <dt className="font-semibold">{questions[k]}</dt>
                      <dd>{r.answers?.[k]}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            ) : (
              "—"
            ),
            <a key={r.id} href={"/admin?request=" + r.id}>
              Revisar alta
            </a>,
          ])}
        />
      </section>
      <section>
        <h2>Solicitudes de embajadores</h2>
        <Grid
          head={["Nombre", "Email", "WhatsApp", "Actividad"]}
          rows={d.leads.map((l) => [l.name, l.email, l.phone, l.occupation])}
        />
      </section>
      <section>
        <h2>Embajadores</h2>
        <form action={change} className={fields}>
          <label>
            Nombre del embajador
            <input required name="name" />
          </label>
          <label>
            Email del embajador
            <input required type="email" name="email" />
          </label>
          <label>
            WhatsApp
            <input required name="phone" />
          </label>
          <label>
            CUIT
            <input name="cuit" />
          </label>
          <Save op="ambassador">Crear e invitar</Save>
        </form>
        {d.ambassadors.map((a) => (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-4"
            key={a.id}
          >
            <p>
              {a.name} · {a.email || "Sin correo"} · {a.user_id ? "Aceptó" : "Pendiente"}
            </p>
            <form action={change} className="flex flex-wrap gap-2">
              <Hidden id={a.id} />
              {!a.email ? (
                <>
                  <input
                    name="email"
                    placeholder="Correo para invitar"
                    aria-label="Correo para invitar"
                    type="email"
                  />
                  <Save op="ambassador">Vincular e invitar</Save>
                </>
              ) : (
                a.active && (
                  <>
                    <input type="hidden" name="email" value={a.email} />
                    <Save op="invite">Reenviar invitación</Save>
                  </>
                )
              )}
              <Save op="ambassadorStatus">{a.active ? "Desactivar" : "Activar"}</Save>
            </form>
          </div>
        ))}
      </section>
      <section>
        <h2>Códigos</h2>
        <p className="mb-4">
          Cada alta recibe un código automático. Podés personalizarlo antes del primer uso. El
          convenio institucional tiene 30 días gratis, 20 % de descuento permanente y no genera
          efectivo.
        </p>
        <form action={change} className={fields}>
          <label>
            Código nuevo
            <input name="code" required pattern={"[A-Za-z0-9_\\-]{3,40}"} />
          </label>
          <label>
            Etiqueta
            <input name="label" required />
          </label>
          <label>
            Tipo
            <select name="type">
              <option value="ambassador">Embajador</option>
              <option value="institutional">Institucional</option>
            </select>
          </label>
          <label>
            Beneficiario
            <select name="beneficiary" required>
              <optgroup label="Embajadores e instituciones">
                {d.ambassadors
                  .filter((a) => a.active)
                  .map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.name}
                    </option>
                  ))}
              </optgroup>
            </select>
          </label>
          <Benefits rate={rate} />
          <Save op="code">Crear código</Save>
        </form>
        <p className="my-4 text-sm">
          El descuento y la prueba se fijan al dar de alta cada alojamiento. Los cambios de
          comisión valen para pagos futuros.
        </p>
        {d.codes.map((c) => (
          <details className="border-t py-3" key={c.id}>
            <summary className="cursor-pointer">
              {c.code} · {c.label} · {c.commission_pct}% · {c.active ? "Activo" : "Inactivo"}
            </summary>
            <form className={fields + " mt-4"} action={change}>
              <Hidden id={c.id} />
              {c.type === "institutional" ? (
                <p>30 días gratis y 20 % de descuento permanente.</p>
              ) : (
                <>
                  <Benefits code={c} rate={rate} />
                  <Save op="code">Guardar beneficios</Save>
                </>
              )}
              <Save op="codeStatus">{c.active ? "Desactivar código" : "Activar código"}</Save>
            </form>
          </details>
        ))}
      </section>
      <section>
        <h2>Alojamientos referidos</h2>
        <p className="mb-4">Se conserva la atribución del primer contacto.</p>
        <Grid
          head={["Alojamiento", "Estado", "Origen", "Código"]}
          rows={d.referrals.map((r) => [
            r.name,
            r.status,
            r.source === "link" ? "Link" : "Manual",
            r.code,
          ])}
        />
      </section>
      <section>
        <details>
          <summary>Registrar titular y CUIT para prevenir autorreferidos</summary>
          <form action={change} className="grid gap-3 py-4 md:grid-cols-2">
            <label>
              Alojamiento
              <select name="id" required>
                <option value="">Elegí uno</option>
                {d.properties.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Titular
              <input name="holder" required />
            </label>
            <label>
              CUIT
              <input
                name="cuit"
                required
                pattern="[0-9]{11}"
                placeholder="11 dígitos sin guiones"
              />
            </label>
            <Save op="identity">Guardar titular y CUIT</Save>
          </form>
        </details>
      </section>
      <section>
        <h2>Abonos sin suscripción automática · {d.month}</h2>
        <p>
          Registrá únicamente abonos ya cobrados o totalmente bonificados. Se usa el importe
          neto del período.
        </p>
        {d.properties
          .filter((p) => p.manual)
          .map((p) => (
            <form
              action={change}
              key={p.id}
              className="mt-3 flex flex-wrap items-center gap-3 border-t pt-3"
            >
              <Hidden id={p.id} />
              <input type="hidden" name="net" value={p.net} />
              <label>
                <input type="checkbox" required /> {p.name} · {money(p.net)}
              </label>
              <Save op="receipt">Registrar abono</Save>
            </form>
          ))}
      </section>
      <Receipts data={d} />
      <section>
        <h2>Liquidaciones</h2>
        <form className="mb-5 flex flex-wrap items-center gap-3">
          <label>
            Período <input type="month" name="month" defaultValue={m} />
          </label>
          <Button>Ver período</Button>
          <a href={path + "/csv?month=" + encodeURIComponent(m)}>Exportar CSV</a>
        </form>
        <div className="mb-5 flex flex-wrap gap-4 text-sm">
          <p>
            Pendiente de pago ·{" "}
            <strong>{money(String(total(cash.filter((l) => l.status === "pending"))))}</strong>
          </p>
          <p>
            Pagado ·{" "}
            <strong>{money(String(total(cash.filter((l) => l.status === "paid"))))}</strong>
          </p>
          <p>
            Crédito de alojamientos ·{" "}
            <strong>{money(String(total(monthly.filter((l) => l.kind === "credit"))))}</strong>
          </p>
        </div>
        <History
          entries={monthly}
          settle={(l) =>
            l.kind === "cash" && l.status === "pending" ? (
              <form action={change} className="grid gap-2">
                <Hidden id={l.id} />
                <input
                  required
                  name="note"
                  placeholder="Referencia del pago"
                  aria-label="Nota de liquidación"
                />
                <input type="hidden" name="month" value={m} />
                <Save op="pay">Marcar pagada</Save>
              </form>
            ) : (
              l.note
            )
          }
        />
      </section>
      <section>
        <h2>Configuración general</h2>
        <p>
          La comisión general se aplica a códigos nuevos y a los que usan el porcentaje
          anterior. Las liquidaciones ya registradas se conservan.
        </p>
        <form action={change} className={fields}>
          <label>
            Comisión de códigos nuevos (%)
            <input
              name="commission"
              type="number"
              required
              min="0"
              max="100"
              step=".01"
              defaultValue={rate}
            />
          </label>
          <label>
            Tope del crédito (%)
            <input
              name="cap"
              type="number"
              min="0"
              max="100"
              step=".01"
              required
              defaultValue={d.config.property_credit_cap_pct}
            />
          </label>
          <label>
            Prueba estándar (días)
            <input
              name="days"
              type="number"
              min="1"
              max="365"
              required
              defaultValue={d.config.standard_trial_days}
            />
          </label>
          <Save op="config">Guardar configuración</Save>
        </form>
      </section>
    </main>
  )
}
