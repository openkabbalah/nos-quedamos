import { Trial } from "./trial"
import { trialAnswers } from "@/lib/intake"
import { phoneKey } from "@/lib/guests"
import { contactoWhatsApp } from "@/lib/contacto"
import { scheduleMetaEvent } from "@/lib/meta-capi"
import { cookies, headers } from "next/headers"
import { rpc } from "@/lib/booking-server"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

async function benefits() {
  const code = (await cookies()).get("nq_ref")?.value
  if (!code) return null
  return rpc<{ days: number; discount: number }>("referral_public", {
    op: "benefits",
    payload: { code },
  })
    .then((data) => ({ ...data, code }))
    .catch(() => null)
}

export async function ReferralBanner({ register = false }: { register?: boolean }) {
  const offer = await benefits()
  if (!offer) return null
  return (
    <aside className="bg-cyan-50 px-4 py-4 text-center text-sm font-medium text-cyan-950">
      Llegaste recomendado: {offer.days} días de prueba
      {offer.discount > 0 ? " y " + offer.discount + "% de descuento de por vida" : ""}.{" "}
      {register ? (
        <strong>Código {offer.code}</strong>
      ) : (
        <Link className="underline" href="/registro">
          Registrar mi alojamiento
        </Link>
      )}
    </aside>
  )
}

async function submit(lead: boolean, form: FormData) {
  "use server"
  const code = lead ? undefined : (await benefits())?.code
  const path = lead ? "/embajadores" : "/registro"
  const payload = Object.fromEntries(
    ["name", "email", "phone", "occupation"].map((k) => [k, String(form.get(k) ?? "").trim()]),
  )
  if (!lead && code) payload.phone = phoneKey(payload.phone)
  const answers = lead ? undefined : trialAnswers(form)
  if (!lead && !answers) return
  const ok =
    !form.get("website") &&
    (await rpc<boolean>("referral_public", {
      op: lead ? "lead" : "register",
      payload: { ...payload, code, answers },
    }).catch(() => false))
  if (ok && !lead) {
    const jar = await cookies()
    const eventId = crypto.randomUUID()
    scheduleMetaEvent({
      eventName: "CompleteRegistration",
      eventId,
      eventSourceUrl: "https://nosquedamos.com.ar/registro",
      request: { headers: await headers() },
      email: payload.email,
      phone: payload.phone,
    })
    jar.set("nq_trial_event", eventId, {
      path: "/registro",
      maxAge: 300,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })
  }
  if (!ok && !lead) return
  redirect(path + "?solicitud=" + (ok ? "lista" : "error") + "#solicitud")
}

export function RequestForm({ lead = false, status }: { lead?: boolean; status?: string }) {
  return (
    <section
      id="solicitud"
      className="mx-auto my-10 max-w-2xl scroll-mt-24 rounded-3xl border border-black/10 bg-white p-6 text-neutral-900 shadow-sm sm:p-10"
    >
      <h2 className="text-2xl font-bold">
        {lead ? "Quiero ser embajador" : "Solicitá el alta"}
      </h2>
      {status === "lista" ? (
        <p className="mt-4" role="status">
          Recibimos tu solicitud.{" "}
          {lead
            ? "Te vamos a contactar para continuar."
            : "Revisamos los datos y te la activamos en el día."}
        </p>
      ) : !lead ? (
        <Trial send={submit.bind(null, false)} initialError={status === "error"} />
      ) : (
        <form action={submit.bind(null, true)} className="mt-6 grid gap-4">
          {status === "error" && (
            <p role="alert">
              No pudimos guardar la solicitud. Revisá los datos y el código o escribinos por
              WhatsApp.
            </p>
          )}
          <input hidden name="website" autoComplete="off" />
          {[
            ["Nombre", "name", "text"],
            ["Email", "email", "email"],
            ["WhatsApp", "phone", "tel"],
            ["¿A qué te dedicás?", "occupation", "text"],
          ].map(([label, key, type]) => (
            <label key={key} className="grid gap-1 text-sm font-semibold">
              {label}
              <input
                className="rounded-xl border border-neutral-400 p-3 text-base font-normal"
                name={key}
                type={type}
                maxLength={180}
                required
              />
            </label>
          ))}
          <Button className="rounded-full text-[var(--nq-on-primary)]">
            Enviar solicitud
          </Button>
        </form>
      )}
      {lead && (
        <div className="mt-5 flex flex-wrap justify-between gap-3 text-sm underline">
          <Link href="/embajador">Ingresá al panel de embajador</Link>
          <a
            data-meta-lead="Embajadores - WhatsApp"
            href={
              "https://wa.me/" +
              contactoWhatsApp +
              "?text=Hola%2C%20quiero%20ser%20embajador%20de%20Nos%20Quedamos"
            }
          >
            Escribinos por WhatsApp
          </a>
        </div>
      )}
    </section>
  )
}
