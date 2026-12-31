"use client"
import { useState, useEffect } from "react"
import { useSource } from "./source"
import { Button } from "@/components/ui/button"
export function Operations({ p, page, epoch }: { p: string; page: string; epoch: number }) {
  const { loadOperations, updateOperation } = useSource()
  const [data, set] = useState<Awaited<ReturnType<typeof loadOperations>>>()
  const [message, show] = useState("")
  const [revision, bump] = useState(0)
  useEffect(() => {
    let active = true
    loadOperations(p, page)
      .then((d) => {
        if (active) set(d)
      })
      .catch(() => show("No pudimos cargar los datos."))
    return () => {
      active = false
    }
  }, [p, page, epoch, revision, loadOperations])
  async function submit(form: FormData) {
    const ok = await updateOperation(p, form)
    show(ok ? "Cambios guardados" : "Revisá los permisos y el importe.")
    if (ok) bump((v) => v + 1)
  }
  return (
    <section className="mb-4 grid gap-3 [&_article]:rounded-xl [&_article]:border [&_article]:bg-white [&_article]:p-4 [&_form]:grid [&_form]:gap-2 [&_input]:border [&_input]:p-2">
      {message && <p role="status">{message}</p>}
      {data?.slots?.length === 0 && (
        <p>
          Todavía no hay turnos. Creá en Ajustes un extra que se cobre por turno y sumale días
          y horarios.
        </p>
      )}
      {data?.slots?.map((s) => (
        <article key={s.id}>
          <h2>
            {s.extras.name} ·{" "}
            {new Date(s.starts_at).toLocaleString("es-AR", {
              timeZone: "America/Argentina/Cordoba",
            })}
          </h2>
          <p>
            {s.occupied} de {s.capacity} lugares
          </p>
          {s.experience_sales.map(
            (x: { contact: string; quantity: number; amount: number }, i: number) => (
              <p key={i}>
                {x.contact} × {x.quantity} · Cobrar $ {x.amount / 100}
              </p>
            ),
          )}
          {s.booking_extras.map(
            (
              x: {
                quantity: number
                bookings: { code: string; status: string; guests: { name: string } | null }
              },
              i: number,
            ) =>
              !["expired", "cancelled"].includes(x.bookings.status) && (
                <p key={i}>
                  {x.bookings.code} · {x.bookings.guests?.name} × {x.quantity}
                </p>
              ),
          )}
        </article>
      ))}
      {data?.groups?.map((g) => (
        <article key={g.id}>
          <h2>{g.contact}</h2>
          <p>
            {g.arrival} al {g.departure} · {g.people} personas · {g.units} unidades
          </p>
          <p>
            {g.spaces} · {g.meals}
          </p>
          {g.status === "requested" ? (
            <form action={submit}>
              <input type="hidden" name="id" value={g.id} />
              <textarea
                name="detail"
                required
                placeholder="Detalle del presupuesto y condiciones"
              />
              <input
                name="price"
                type="number"
                min={1}
                required
                placeholder="Total en pesos"
              />
              <Button>Enviar presupuesto</Button>
            </form>
          ) : (
            <p>
              {g.status === "accepted" ? "Aceptado" : "Enviado"} · $ {g.total / 100}
            </p>
          )}
        </article>
      ))}
      {data?.alerts?.map((a) => (
        <article key={a.day + a.type}>
          <h2>Fin de semana largo · {a.title}</h2>
          <p>{a.day} · 15% sobre la base y mínimo de 2 noches</p>
          <form action={submit}>
            <input type="hidden" name="id" value={a.type} />
            <input type="hidden" name="day" value={a.day} />
            <input
              aria-label="Tarifa en pesos"
              name="price"
              type="number"
              defaultValue={a.price}
            />
            <Button>Aplicar al feriado</Button>
          </form>
        </article>
      ))}
    </section>
  )
}
