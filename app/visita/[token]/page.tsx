import { Celebration, DrawCheck } from "@/components/booking/feedback"
import { rpc } from "@/lib/booking-server"
import { redirect, notFound } from "next/navigation"
import { cookies } from "next/headers"
import { CalendarPlus, MapPin, MessageCircle } from "lucide-react"
import { guestTheme } from "@/lib/guest-theme"
import { shortDate } from "@/lib/booking"
import { toIcs } from "@/lib/plan"
import { Wizard } from "./wizard"
import { Button } from "@/components/ui/button"
import { ReviewForm } from "./review"
type Stay = {
  receipt: string
  name: string
  rules: string
  color: string | null
  background: string | null
  location: string | null
  lat: number | null
  lng: number | null
  whatsapp: string | null
  unit: string
  start: string
  end: string
  arrival: string
  departure: string
}
async function summary(link: string, completed: boolean) {
  const stay = await rpc<Stay | null>("stay_summary", { link, completed }).catch(() => null)
  if (!stay) notFound()
  return stay
}
async function send(t: string, f: FormData) {
  "use server"
  const { receipt } = await summary(t, false)
  const answer = Object.fromEntries(f)
  if (answer.dni) answer.dni = f.getAll("dni").join(",")
  const result = await rpc<{ url?: string }>("visit_link", { t, answer }).catch(() => null)
  if (result)
    (await cookies()).set("stay", receipt, {
      path: "/visita/" + t,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 86400,
    })
  redirect("/visita/" + t + (result ? "?ok=1" : "?error=1"))
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  const { token } = await params,
    q = await searchParams
  if (q.ok) {
    const link = (await cookies()).get("stay")?.value
    if (!link) notFound()
    const stay = await summary(link, true)
    return (
      <Visit stay={stay}>
        <Welcome stay={stay} />
      </Visit>
    )
  }
  const v = await rpc<{
    kind: string
    name: string
    rules: string
    adults: number
    guest?: string
  }>("visit_link", { t: token }).catch(() => notFound())
  if (v.kind === "review") {
    async function review(rating: number, feedback: string) {
      "use server"
      return rpc<{ url?: string | null }>("visit_link", {
        t: token,
        answer: { rating, feedback },
      }).catch(() => null)
    }
    return (
      <main className="mx-auto max-w-lg px-5 py-12">
        <ReviewForm name={v.name} guest={v.guest ?? ""} submit={review} />
      </main>
    )
  }
  const stay = await summary(token, false)
  return (
    <Visit stay={stay} editing>
      {q.error && (
        <p role="alert" className="text-destructive">
          No pudimos registrar el check-in. Revisá los datos y la firma.
        </p>
      )}
      <Wizard send={send.bind(null, token)} adults={v.adults} rules={v.rules} />
    </Visit>
  )
}

function Visit({
  stay: s,
  children,
  editing = false,
}: {
  stay: Stay
  children: React.ReactNode
  editing?: boolean
}) {
  return (
    <main className="guest px-4 py-7 sm:py-12" style={guestTheme(s)}>
      <div className="mx-auto max-w-xl space-y-6">
        <header className="text-center">
          {!editing && (
            <div className="mx-auto mb-4 grid size-14 place-items-center rounded-full bg-primary">
              <Celebration soft color={s.color} />
              <DrawCheck size={32} />
            </div>
          )}
          <p className="mb-2 text-xs font-semibold tracking-[.17em] uppercase">{s.name}</p>
          <h1 aria-live="polite" className="text-4xl sm:text-5xl">
            {editing ? "Check-in online" : "Ya está todo listo"}
          </h1>
          {!editing && (
            <p className="mt-3 text-muted-foreground">
              Registramos tu check-in. ¡Te esperamos!
            </p>
          )}
        </header>
        <section aria-label="Tu reserva" className="rounded-3xl bg-secondary p-5 sm:p-6">
          <p className="mb-4 font-semibold">{s.unit}</p>
          <div className="grid grid-cols-2 divide-x divide-stone-300">
            {[
              ["Ingreso", s.start, s.arrival],
              ["Egreso", s.end, s.departure],
            ].map(([label, date, time]) => (
              <div key={label} className="space-y-1 text-sm even:pl-4">
                <p className="text-muted-foreground">{label}</p>
                <strong className="block sm:text-base">{shortDate(date)}</strong>
                <p>{time} h</p>
              </div>
            ))}
          </div>
        </section>
        {children}
      </div>
    </main>
  )
}

function Welcome({ stay: s }: { stay: Stay }) {
  const destination = s.lat != null && s.lng != null ? s.lat + "," + s.lng : s.location
  const phone = s.whatsapp?.replace(/\D/g, "")
  const calendar = toIcs(s.name, [
    { id: crypto.randomUUID(), start: s.start, end: s.end, summary: "Estadía en " + s.name },
  ])
  return (
    <section className="guest-card space-y-5 p-5 sm:p-8">
      {destination && (
        <div>
          <h2 className="mb-2 text-2xl">Cómo llegar</h2>
          <p className="text-sm text-muted-foreground">{s.location}</p>
          <Button asChild className="mt-4 w-full rounded-full">
            <a
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" +
                encodeURIComponent(destination)
              }
            >
              <MapPin />
              Abrir en Google Maps
            </a>
          </Button>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {phone && (
          <Button asChild variant="outline">
            <a href={"https://wa.me/" + phone}>
              <MessageCircle />
              WhatsApp
            </a>
          </Button>
        )}
        <Button asChild variant="outline">
          <a
            download="reserva.ics"
            href={"data:text/calendar;charset=utf-8," + encodeURIComponent(calendar)}
          >
            <CalendarPlus />
            Agregar al calendario
          </a>
        </Button>
      </div>
      {s.rules && (
        <div className="border-t pt-5">
          <h2 className="mb-2 text-2xl">Normas de la casa</h2>
          <p className="text-sm leading-relaxed whitespace-pre-line">{s.rules}</p>
        </div>
      )}
    </section>
  )
}
