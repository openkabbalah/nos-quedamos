import { rpc } from "@/lib/booking-server"
import { redirect, notFound } from "next/navigation"
import { Signature } from "./signature"
import { Button } from "@/components/ui/button"
import { ReviewForm } from "./review"
import { VisitNotice } from "./notice"

export const metadata = { robots: { index: false, follow: false } }

async function send(t: string, f: FormData) {
  "use server"
  const answer = Object.fromEntries(f)
  if (answer.dni) answer.dni = f.getAll("dni").join(",")
  const result = await rpc<{ url?: string }>("visit_link", { t, answer }).catch(() => null)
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
  if (q.ok) return <p className="p-8">¡Gracias! Registramos tus datos.</p>
  const v = await rpc<{
    kind: string
    name: string
    rules: string
    adults: number
    guest?: string
  }>("visit_link", { t: token }).catch((error: unknown) => {
    const cause = error instanceof Error ? error.cause : null
    // invalid_parameter_value, no_data_found o UUID malformado.
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      ["22023", "P0002", "22P02"].includes(String(cause.code))
    )
      notFound()
    return null
  })
  if (!v || (v.kind !== "arrival" && v.kind !== "review")) return <VisitNotice temporary />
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
  return (
    <form
      action={send.bind(null, token)}
      className="mx-auto grid max-w-lg gap-4 p-5 [&_input]:border [&_input]:p-2"
    >
      <h1>{v.name}</h1>
      {q.error && <p>Revisá los datos y la firma.</p>}
      <h2>Check-in online</h2>
      {Array.from({ length: v.adults }, (_, i) => (
        <label key={i}>
          DNI adulto {i + 1}{" "}
          <input required name="dni" pattern="[0-9]{6,10}" inputMode="numeric" />
        </label>
      ))}
      <label>
        Patente <input name="plate" />
      </label>
      <label>
        Hora de llegada <input required type="time" name="time" />
      </label>
      <label>
        Alergias <input name="allergies" />
      </label>
      <p>{v.rules}</p>
      <label>
        <input type="checkbox" required name="rules" /> Acepto las normas
      </label>
      Firmá acá
      <Signature />
      <Button>Enviar</Button>
    </form>
  )
}
