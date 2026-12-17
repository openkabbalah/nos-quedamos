import { notFound } from "next/navigation"
import Image from "next/image"
import { serverClient } from "@/lib/supabase/server"
import { getProperty } from "@/lib/booking-server"
import { dateLabel, states, type Property } from "@/lib/panel"
import { bookingLines } from "@/lib/booking-sheet"
import { loadBooking } from "../../../actions"
import { Preview } from "./preview"
import "./paper.css"

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
function Rows({ lines }: { lines: string[][] }) {
  return (
    <table>
      <tbody>
        {lines.map((row, i) => (
          <tr key={i}>
            {row.map((text, j) => (
              <td key={j}>{text}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
function stayDate(day: string, time: string) {
  return (
    <>
      <strong>{dateLabel(day, { dateStyle: "long" })}</strong>
      {time && <span> · {time.slice(0, 5)} h</span>}
    </>
  )
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ booking: string }>
  searchParams: Promise<{ p?: string }>
}) {
  const { booking } = await params
  const { p } = await searchParams
  if (typeof p !== "string" || !uuid.test(p) || !uuid.test(booking)) notFound()
  const client = await serverClient(true)
  if (!client || !(await client.auth.getUser()).data.user) notFound()
  const { data } = await client.rpc("panel_properties")
  const property = (data as Property[] | null)?.find(
    (a) => a.id === p && (a.role === "owner" || a.role === "reception"),
  )
  if (!property) notFound()
  const b = await loadBooking(p, booking)
  if (!b) notFound()
  const logo = (await getProperty(property.slug))?.logo
  const v = b.variables
  const d = bookingLines(b)
  return (
    <Preview back={"/panel?p=" + p + "&reserva=" + booking}>
      <article className="booking-paper">
        <header>
          <Image
            loading="eager"
            className="ridge"
            src="/sierras.svg"
            alt=""
            width={460}
            height={200}
            unoptimized
          />
          {logo && (
            <Image
              loading="eager"
              className="host-logo"
              src={logo}
              alt=""
              width={70}
              height={70}
              unoptimized
            />
          )}
          <div>
            <h1>{v.alojamiento ?? property.name}</h1>
            <p>{v.ubicacion}</p>
            {v.whatsapp && <p>WhatsApp · {v.whatsapp}</p>}
          </div>
          <div className="reference">
            <small>Reserva</small>
            <strong>{b.code}</strong>
            {states[b.status] ?? b.status}
          </div>
        </header>
        <section>
          <h2>Huésped</h2>
          <p>
            <strong>{b.name}</strong>
            {b.dni && " · DNI " + b.dni}
          </p>
          <p>
            {[b.whatsapp && "WhatsApp " + b.whatsapp, b.email].filter(Boolean).join(" · ")}
          </p>
        </section>
        <section className="stay">
          <h2>
            Estadía · {d.nights} {d.nights === 1 ? "noche" : "noches"}
          </h2>
          <div className="dates">
            <div>
              <small>Ingreso</small>
              {stayDate(b.start, b.arrival)}
            </div>
            <div>
              <small>Salida</small>
              {stayDate(b.end, b.departure)}
            </div>
          </div>
          <p>
            Unidades · <strong>{d.units || "Sin asignar"}</strong>
          </p>
          <p>
            {b.adults} {b.adults === 1 ? "adulto" : "adultos"} · {b.children}{" "}
            {b.children === 1 ? "niño" : "niños"} · {b.babies}{" "}
            {b.babies === 1 ? "bebé" : "bebés"} · {b.pets}{" "}
            {b.pets === 1 ? "mascota" : "mascotas"}
          </p>
        </section>
        {d.extras.length > 0 && (
          <section>
            <h2>Extras</h2>
            <Rows lines={d.extras} />
          </section>
        )}
        <section>
          <h2>Importes</h2>
          {d.nightly.length > 0 && (
            <div className="nightly">
              <small>Detalle por noche</small>
              <Rows lines={d.nightly} />
            </div>
          )}
          <div className="totals">
            <Rows lines={d.amounts} />
            <p className="balance">
              Saldo a pagar en el alojamiento <strong>{d.balance}</strong>
            </p>
          </div>
        </section>
        <section>
          <h2>Pagos registrados</h2>
          {d.payments.length ? <Rows lines={d.payments} /> : <p>Sin pagos registrados</p>}
        </section>
        <div className="memo">
          {b.notes && (
            <section>
              <h2>Notas de la reserva</h2>
              <p className="notes">{b.notes}</p>
            </section>
          )}
          {b.guestNotes && (
            <section>
              <h2>Notas del huésped</h2>
              <p className="notes">{b.guestNotes}</p>
            </section>
          )}
        </div>
        {v.politicas && (
          <section>
            <h2>Políticas del alojamiento</h2>
            <p className="notes">{v.politicas}</p>
          </section>
        )}
        <footer>
          <Image loading="eager" src="/logo.svg" width={24} height={24} alt="" unoptimized />
          Reserva gestionada con Nos Quedamos · nosquedamos.com.ar
        </footer>
      </article>
    </Preview>
  )
}
