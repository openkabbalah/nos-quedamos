"use client"
import { useEffect, useState } from "react"
import { guestTheme } from "@/lib/guest-theme"
import { useRouter } from "next/navigation"
import { Celebration, DrawCheck, prepareSound } from "./feedback"
import { Clock, AlertCircle } from "lucide-react"
import { paymentResult, type Result } from "@/app/(public)/[slug]/result"
import {
  shortDate,
  type Property,
  type Hold,
  type Option,
  type StayRequest,
} from "@/lib/booking"
import { toIcs } from "@/lib/plan"
import { pesos } from "@/lib/money"
import { Booking } from "./booking"

export function PaymentResult({
  property: p,
  reference,
  initial,
}: {
  property: Property
  reference: string
  initial: Result | null
}) {
  const router = useRouter()
  const [result, setResult] = useState(initial)
  const [elapsed, finish] = useState(false)
  const [retry, resume] = useState<{ hold: Hold; selected: Option; r: StayRequest }>()
  const pending = result?.status === "pending"
  const confirmed = result?.status === "confirmed"
  useEffect(() => {
    if (!pending) return
    let stopped = false,
      busy = false
    const poll = setInterval(async () => {
      if (busy) return
      busy = true
      try {
        const next = await paymentResult(p.slug, reference)
        if (!stopped && next) setResult(next)
      } catch {
        /* Reintentar en el próximo intervalo. */
      } finally {
        busy = false
      }
    }, 3000)
    const timeout = setTimeout(() => {
      clearInterval(poll)
      finish(true)
    }, 30000)
    return () => {
      stopped = true
      clearInterval(poll)
      clearTimeout(timeout)
    }
  }, [pending, p.slug, reference])
  const home = "/" + p.slug
  function retryPayment() {
    if (!result) return
    try {
      const saved = JSON.parse(sessionStorage.getItem("mp:" + p.slug) ?? "null")
      if (
        result.status === "rejected" &&
        saved?.hold.code === result.code &&
        Date.parse(saved.hold.expiresAt) > Date.now()
      ) {
        resume(saved)
        return
      }
    } catch {
      /* Sin sesión hay que volver a validar disponibilidad. */
    }
    router.push(home + "?desde=" + result.start + "&hasta=" + result.end)
  }
  if (retry) return <Booking property={p} initial={retry.r} retry={retry} />
  const Icon = confirmed ? DrawCheck : pending ? Clock : AlertCircle
  const phone = p.whatsapp?.replace(/\D/g, "")
  const messages = {
    confirmed: "Te enviamos el detalle por mail.",
    pending: elapsed
      ? "Te avisaremos por mail cuando se confirme."
      : "Esperá unos segundos. No vuelvas a pagar.",
    refund:
      "El pago requiere una devolución. Contactá al alojamiento antes de volver a pagar.",
    cancelled: "La reserva ya no está vigente. Volvé a consultar la disponibilidad.",
    rejected: "Podés reintentar mientras siga vigente el bloqueo.",
  }
  const button =
    "block rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground text-center"
  return (
    <main
      onPointerDownCapture={prepareSound}
      onKeyDownCapture={prepareSound}
      style={guestTheme(p)}
      className="guest px-4 py-8 sm:py-16"
    >
      {confirmed && result && <Celebration code={result.code} color={p.color} />}
      <article className="guest-card mx-auto max-w-xl space-y-6 p-6 sm:p-10">
        <div className="flex items-center gap-3 font-semibold">
          <Icon aria-hidden className="text-primary bg-secondary rounded-full p-3" size={52} />
          {p.name}
        </div>
        <div role="status" aria-live="polite" className="space-y-3">
          <h1
            style={{ fontFamily: '"Fraunces Variable", Georgia, serif' }}
            className="text-4xl"
          >
            {!result
              ? "No pudimos consultar tu reserva"
              : confirmed
                ? "¡Reserva confirmada!"
                : pending
                  ? "Estamos confirmando tu pago"
                  : "No pudimos procesar el pago"}
          </h1>
          <p>
            {result
              ? messages[result.status]
              : "Revisá el link o consultá con el alojamiento antes de volver a pagar."}
          </p>
        </div>
        {confirmed && result && (
          <>
            <dl className="divide-y rounded-2xl bg-secondary px-4">
              {[
                ["Código", result.code],
                ["Unidad", result.unit],
                ["Ingreso", shortDate(result.start) + " · " + p.arrival],
                ["Egreso", shortDate(result.end) + " · " + p.departure],
                ["Seña pagada", pesos(BigInt(result.paid))],
                ["Saldo a abonar", pesos(BigInt(result.balance))],
              ].map(
                ([label, value]) =>
                  value && (
                    <div
                      key={label}
                      className="flex flex-wrap justify-between gap-2 py-3 text-sm"
                    >
                      <dt>{label}</dt>
                      <dd className="font-semibold">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
            {p.location && (
              <p>
                <strong>Ubicación</strong>
                <br />
                {p.location}
              </p>
            )}
            {p.policies && (
              <p className="whitespace-pre-line text-sm">
                <strong>Políticas</strong>
                <br />
                {p.policies}
              </p>
            )}
            <a
              className={button}
              download="reserva.ics"
              href={
                "data:text/calendar;charset=utf-8," +
                encodeURIComponent(
                  toIcs(p.name, [
                    {
                      id: result.code,
                      start: result.start,
                      end: result.end,
                      summary: "Estadía en " + p.name,
                    },
                  ]),
                )
              }
            >
              Agregar al calendario
            </a>
          </>
        )}
        {(result?.status === "cancelled" || result?.status === "rejected") && (
          <button className={button + " w-full"} onClick={retryPayment}>
            Reintentar
          </button>
        )}
        {phone && (
          <a
            className="block rounded-xl border p-3 text-center font-semibold"
            href={"https://wa.me/" + phone}
          >
            Escribinos por WhatsApp
          </a>
        )}
        <a className="block py-2 text-center underline" href={home}>
          Volver al inicio
        </a>
      </article>
    </main>
  )
}
