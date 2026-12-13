import { backend } from "@/lib/booking-server"
import { notFound, redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
async function accept(t: string) {
  "use server"
  const { error } = await backend()
    .from("group_quotes")
    .update({ status: "accepted" })
    .eq("invitation", t)
    .eq("status", "offered")
    .select("id")
    .single()
  if (error) throw Error("Presupuesto vencido")
  redirect("/grupo/" + t)
}
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const { data: g } = await backend()
    .from("group_quotes")
    .select("*")
    .eq("invitation", token)
    .in("status", ["offered", "accepted"])
    .single()
  if (!g) notFound()
  return (
    <main className="mx-auto max-w-lg space-y-4 p-6">
      <h1>Presupuesto de grupo</h1>
      <p>
        {g.arrival} al {g.departure} · {g.people} personas · {g.units} unidades
      </p>
      <p className="whitespace-pre-wrap">{g.detail}</p>
      <strong>$ {(g.total / 100).toLocaleString("es-AR")}</strong>
      {g.status === "accepted" ? (
        <p>Presupuesto aceptado. Coordiná la reserva con el alojamiento.</p>
      ) : (
        <form action={accept.bind(null, token)}>
          <Button>Aceptar presupuesto</Button>
        </form>
      )}
    </main>
  )
}
