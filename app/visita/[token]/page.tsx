import { rpc } from "@/lib/booking-server"
import { redirect, notFound } from "next/navigation"
import { Signature } from "./signature"
import { Button } from "@/components/ui/button"
async function send(t: string, f: FormData) {
  "use server"
  const answer = Object.fromEntries(f)
  if (answer.dni) answer.dni = f.getAll("dni").join(",")
  const result = await rpc<{ url?: string }>("visit_link", { t, answer }).catch(() => null)
  if (result?.url?.startsWith("https://")) redirect(result.url)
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
  const v = await rpc<{ kind: string; name: string; rules: string; adults: number }>(
    "visit_link",
    { t: token },
  ).catch(() => notFound())
  return (
    <form
      action={send.bind(null, token)}
      className="mx-auto grid max-w-lg gap-4 p-5 [&_input]:border [&_input]:p-2"
    >
      <h1>{v.name}</h1>
      {q.error && <p>Revisá los datos y la firma.</p>}
      {v.kind === "arrival" ? (
        <>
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
        </>
      ) : (
        <>
          <label>
            ¿Cómo fue tu estadía?{" "}
            <select name="rating">
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          <textarea
            name="feedback"
            placeholder="Comentario privado para el alojamiento (1 a 3 puntos)"
          />
        </>
      )}
      <Button>Enviar</Button>
    </form>
  )
}
