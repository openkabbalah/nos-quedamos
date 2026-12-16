import { guestTheme } from "@/lib/guest-theme"
import { backend, getProperty, rpc } from "@/lib/booking-server"
import { payments } from "@/lib/payments-server"
import { notFound, redirect } from "next/navigation"
import { Button } from "@/components/ui/button"

import { bookingOptions } from "@/lib/booking"
import { pesos } from "@/lib/money"
const blocks = [
  ["slot", "Experiencias", "Sumá actividades a tu estadía o reservalas por separado."],
  ["gift", "Regalar una estadía", "Comprá un voucher para regalar."],
  ["group", "Grupos", "¿Vienen 10 o más? Pedí un presupuesto para el grupo."],
  ["wait", "Lista de espera", "¿No hay lugar en tus fechas? Te avisamos si se libera."],
] as const

async function submit(slug: string, kind: (typeof blocks)[number][0], f: FormData) {
  "use server"
  const p = await getProperty(slug)
  if (!p || !bookingOptions(p)[kind]) notFound()
  const text = (key: string) => String(f.get(key) || "").trim()
  const contact = text("email")
  const n = Number(text("people"))
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) throw Error("Correo inválido")
  if (kind === "gift") {
    const { checkout } = await payments({
      action: "preference",
      gift: {
        p: p.id,
        buyer_email: contact,
        for_name: text("name"),
        pesos: Number(text("amount")),
      },
    })
    redirect(checkout)
  }
  try {
    if (kind === "slot")
      await rpc("reserve_experience", { p: p.id, s: text("slot"), n, email: contact })
    else {
      const arrival = text("arrival"),
        departure = text("departure")
      if (!(departure > arrival && Number.isInteger(n) && n > 0)) throw Error()
      const common = { property_id: p.id, contact }
      const { error } =
        kind === "group"
          ? await backend()
              .from("group_quotes")
              .insert({
                ...common,
                arrival,
                departure,
                people: n,
                units: Number(text("units")),
                spaces: text("spaces"),
                meals: text("meals"),
                total: 0,
                status: "requested",
              })
          : await backend()
              .from("waitlist")
              .insert({ ...common, check_in: arrival, check_out: departure, guests: n })
      if (error) throw error
    }
  } catch {
    redirect("/" + slug + "/extras?error=1")
  }
  redirect("/" + slug + "/extras?ok=1")
}
export default async function Extras({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ ok?: string; error?: string }>
}) {
  const { slug } = await params,
    p = await getProperty(slug)
  if (!p) notFound()
  const q = await searchParams
  const options = bookingOptions(p)
  const slots = p.extras.flatMap((e) =>
    e.slots
      .filter((s) => s.free > 0)
      .map((s) => (
        <option key={s.id} value={s.id}>
          {e.name} · {s.date} · {pesos(BigInt(e.price))} · {s.free} lugares
        </option>
      )),
  )
  return (
    <div className="guest" style={guestTheme(p)}>
      <main className="mx-auto max-w-xl space-y-4 p-5 [&_form]:grid [&_form]:gap-3 [&_input]:w-full [&_input]:rounded [&_input]:border [&_input]:p-2">
        <a href={"/" + slug}>← {p.name}</a>
        <h1 className="text-3xl font-bold">Más formas de reservar</h1>
        <p>Elegí una opción y completá tus datos para enviar tu pedido a {p.name}.</p>
        {!Object.values(options).some(Boolean) && (
          <p>Por ahora no hay opciones disponibles.</p>
        )}
        {q.ok && <p role="status">Registramos tu pedido.</p>}
        {q.error && <p role="alert">Revisá las fechas y los cupos e intentá de nuevo.</p>}
        {blocks.map(([k, title, description]) =>
          !options[k] ? null : (
            <details key={k} className="rounded-xl border bg-white p-5">
              <summary className="cursor-pointer font-semibold">
                {title}
                <span className="mt-1 block text-sm font-normal text-muted-foreground">
                  {description}
                </span>
                <span className="mt-3 inline-block rounded-lg bg-primary px-4 py-2 text-sm text-white">
                  Ver formulario
                </span>
              </summary>
              <form action={submit.bind(null, slug, k)} className="mt-4">
                <label>
                  Correo
                  <input name="email" type="email" required />
                </label>
                {k === "gift" ? (
                  <>
                    <label>
                      Para quién
                      <input required name="name" maxLength={60} />
                    </label>
                    <label>
                      Importe en pesos
                      <input required name="amount" type="number" min={1000} max={10000000} />
                    </label>
                  </>
                ) : (
                  <>
                    <label>
                      Personas
                      <input name="people" required type="number" min={1} />
                    </label>
                    {k === "slot" ? (
                      <>
                        <select required aria-label="Turno" className="w-full" name="slot">
                          {slots}
                        </select>
                        <p>Pagás en el alojamiento.</p>
                      </>
                    ) : (
                      <>
                        <label>
                          Llegada
                          <input required name="arrival" type="date" min={p.earliest} />
                        </label>
                        <label>
                          Salida
                          <input required name="departure" type="date" />
                        </label>
                        {k === "group" && (
                          <>
                            <label>
                              Unidades
                              <input name="units" required type="number" min={1} />
                            </label>
                            <label>
                              Espacios
                              <input name="spaces" />
                            </label>
                            <label>
                              Comidas
                              <input name="meals" />
                            </label>
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
                <Button>
                  {k === "gift"
                    ? "Comprar con Mercado Pago"
                    : k === "slot"
                      ? "Reservar turno"
                      : k === "group"
                        ? "Pedir presupuesto"
                        : "Anotarme"}
                </Button>
              </form>
            </details>
          ),
        )}
      </main>
    </div>
  )
}
