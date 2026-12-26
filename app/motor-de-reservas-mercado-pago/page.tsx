import type { Metadata } from "next"
import Link from "next/link"
import { BadgeCheck, CalendarDays, Check, CreditCard, Smartphone } from "lucide-react"
import {
  JsonLd,
  SiteFooter,
  SiteHeader,
  ars,
  breadcrumbJsonLd,
  contact,
  display,
  faqJsonLd,
  landingTheme,
  organizationJsonLd,
  plans,
  site,
  softwareJsonLd,
  trialText,
  webPageJsonLd,
} from "@/components/landing/site"
import { Cta, Table, body, h2, note } from "@/components/landing/content"
import { DepositSimulator } from "@/components/landing/deposit-simulator"

const path = "/motor-de-reservas-mercado-pago"
const title = "Motor de reservas con Mercado Pago | Nos Quedamos"
const description =
  "Cobrá señas online con Mercado Pago y confirmá reservas automáticamente. También aceptá transferencias bancarias. Para alojamientos de Argentina. Probalo gratis."

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Cobrá señas con Mercado Pago y confirmá reservas automáticamente",
    description:
      "Tus huéspedes pagan la seña desde el celular y la reserva se confirma sola. Conocé el motor de reservas de Nos Quedamos.",
    url: site + path,
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "article",
  },
}

const link = (href: string, text: string) => (
  <Link href={href} className="font-semibold text-[#0095B3] underline underline-offset-4">
    {text}
  </Link>
)

const pasos = [
  [CalendarDays, "El huésped elige las fechas", "Llegada, salida y cantidad de personas."],
  [
    Smartphone,
    "Ve el precio y la seña",
    "Sabe cuánto cuesta la estadía y cuánto tiene que pagar para reservar.",
  ],
  [
    CreditCard,
    "Paga con Mercado Pago",
    "Con los medios que ofrece Mercado Pago, como tarjeta. Mientras paga, las fechas quedan apartadas unos minutos.",
  ],
  [
    BadgeCheck,
    "La reserva se confirma sola",
    "Con el pago aprobado, se confirma, las fechas se ocupan en tu calendario y el huésped recibe la confirmación.",
  ],
] as const

const faqs = [
  [
    "¿Qué motor de reservas permite cobrar señas con Mercado Pago en Argentina?",
    "Nos Quedamos permite cobrar señas online con Mercado Pago y confirmar la reserva automáticamente cuando se aprueba el pago. La integración está en el plan Pro, de $79.000 por mes.",
  ],
  [
    "¿Se puede confirmar una reserva automáticamente cuando el huésped paga?",
    "Sí. Con Nos Quedamos y Mercado Pago, la reserva se confirma sola cuando el pago queda aprobado. El dueño no tiene que verificar comprobantes ni movimientos bancarios.",
  ],
  [
    "¿Puedo aceptar transferencias bancarias y Mercado Pago al mismo tiempo?",
    "Sí. El plan Pro de Nos Quedamos permite ofrecer las dos opciones. El plan Base incluye el cobro de señas por transferencia con carga de comprobantes.",
  ],
  [
    "¿Cuánto cobra Mercado Pago por una reserva de alojamiento?",
    "Depende de las tarifas y condiciones de la cuenta de Mercado Pago del alojamiento. Si solo cobrás la seña, el costo se calcula sobre ese importe. Nos Quedamos cobra 0% de comisión por reserva.",
  ],
  [
    "¿Qué pasa si un huésped cancela una reserva pagada con Mercado Pago?",
    "La devolución depende de la política de cancelación del alojamiento y de la normativa vigente. Cuando corresponde un reintegro, el alojamiento lo gestiona desde su cuenta de Mercado Pago.",
  ],
  [
    "¿Necesito tener una tienda online para cobrar reservas con Mercado Pago?",
    "No. Nos Quedamos incluye un motor de reservas propio que cobra con Mercado Pago en el plan Pro. El equipo hace la configuración inicial sin costo de instalación.",
  ],
] as const

export default function MercadoPago() {
  const cta = contact(trialText)
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Motor de reservas con Mercado Pago")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={cta}
        nav={[
          ["#como-funciona", "Cómo funciona"],
          ["#comparacion", "Mercado Pago o transferencia"],
          ["#simulador", "Simulador de seña"],
          ["#preguntas", "Preguntas"],
        ]}
      />

      <main>
        <section className="mx-auto max-w-4xl px-5 pt-10 pb-16 lg:pt-16">
          <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
            <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Motor de reservas con
            Mercado Pago
          </nav>
          <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
            Motor de reservas con Mercado Pago para alojamientos en Argentina
          </h1>
          <p className={body}>
            Cobrá señas online y recibí reservas confirmadas automáticamente, incluso mientras
            dormís. Tus huéspedes eligen las fechas, ven el precio final y pagan la seña con
            Mercado Pago desde el celular. Cuando el pago se aprueba, la reserva se confirma
            sola y queda en tu calendario.
          </p>
          <p className={body}>También podés seguir recibiendo señas por transferencia.</p>
          <div className="mt-8">
            <Cta link={cta} />
          </div>
          <p className="mt-5 text-sm text-[#5B7078]">
            Mercado Pago incluido en el plan Pro · Sin comisión por reserva de Nos Quedamos ·
            Sin costo de instalación
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                ¿Cuánto tiempo dedicás a controlar transferencias y comprobantes?
              </h2>
              <p className={body}>
                Alguien quiere reservar una cabaña. Le pasás el precio, calculás la seña, le
                mandás el alias… y empieza la espera. En un fin de semana largo podés tener
                muchas conversaciones y pagos pendientes a la vez.
              </p>
              <p className={body}>
                Con Mercado Pago integrado en tu motor de reservas, el huésped paga y recibe la
                confirmación sin esperar a que revises tu cuenta. Vos seguís con lo tuyo
                mientras las reservas se concretan.
              </p>
            </div>
            <ul className="grid gap-2">
              {[
                "¿Ya hizo la transferencia?",
                "¿Me mandó el comprobante?",
                "¿Entró la plata en la cuenta?",
                "¿El importe es el correcto?",
                "¿A qué reserva corresponde este pago?",
                "¿Ya le confirmé las fechas?",
              ].map((c) => (
                <li
                  key={c}
                  className="w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 shadow-sm"
                >
                  {c}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cómo funciona un motor de reservas con Mercado Pago?
          </h2>
          <p className={body + " max-w-3xl"}>
            El huésped paga la seña online y la reserva se confirma automáticamente cuando
            Mercado Pago aprueba la operación. Sin capturas de pantalla ni comprobantes por
            WhatsApp.
          </p>
          <ol className="mt-10 grid gap-5 md:grid-cols-4">
            {pasos.map(([Icon, t, d], i) => (
              <li key={t} className="rounded-3xl bg-[#F5F8F9] p-6">
                <span className="flex items-center justify-between">
                  <span className="text-4xl text-[#0095B3]" style={display}>
                    {i + 1}
                  </span>
                  <Icon className="text-[#0095B3]" />
                </span>
                <h3 className="mt-3 text-lg">{t}</h3>
                <p className="mt-2 text-[#47606A]">{d}</p>
              </li>
            ))}
          </ol>
          <p className={note}>
            Cada alojamiento conecta su propia cuenta de Mercado Pago: la seña entra en esa
            cuenta, no en la nuestra. Si el pago no se aprueba, las fechas apartadas se liberan
            solas.
          </p>
          <div className="mt-8">
            <Cta link={cta} />
          </div>
        </section>

        <section className="bg-[#0B2A33] text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                Una reserva a las 23:30 de un sábado
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/80">
                Una familia arma sus vacaciones en las Sierras de Córdoba. Te encuentra en
                Instagram, entra a tu motor de reservas, elige una cabaña para cuatro y paga la
                seña con Mercado Pago. Con el pago aprobado, recibe la confirmación.
              </p>
              <p className="mt-4 text-lg leading-relaxed text-white/80">
                A la mañana siguiente, la estadía ya está confirmada en tu calendario. No
                mandaste el alias, no revisaste movimientos ni contestaste mensajes fuera de
                horario. Con el plan Pro, esas fechas también se bloquean en Airbnb y Booking:{" "}
                <Link
                  href="/sincronizar-airbnb-booking"
                  className="font-semibold text-[#22D3EE] underline underline-offset-4"
                >
                  sincronizá tu disponibilidad
                </Link>
                .
              </p>
            </div>
            <div>
              <div className="overflow-x-auto rounded-3xl bg-white/10 p-6">
                <table className="w-full min-w-[320px]">
                  <tbody>
                    {[
                      ["Precio por noche", "$120.000"],
                      ["Noches", "4"],
                      ["Total de la estadía", "$480.000"],
                      ["Seña del 30%", "$144.000"],
                      ["Saldo pendiente", "$336.000"],
                    ].map(([k, v]) => (
                      <tr key={k} className="border-b border-white/10 last:border-0">
                        <td className="py-3">{k}</td>
                        <td className="py-3 text-right font-semibold">{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-white/60">
                Ejemplo ilustrativo. El porcentaje de seña y cómo se paga el saldo dependen de
                la política de cada alojamiento.
              </p>
            </div>
          </div>
        </section>

        <section id="comparacion" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Mercado Pago o transferencia: ¿qué conviene para cobrar señas?
          </h2>
          <p className={body}>
            Las dos tienen ventajas. Depende de cómo manejás tu alojamiento y de lo que
            prefieren tus huéspedes.
          </p>
          <Table
            head={["Característica", "Transferencia", "Mercado Pago"]}
            rows={[
              ["Forma de pago", "Transferencia a tu cuenta", "Online, con los medios de MP"],
              ["Comprobante del huésped", "Lo sube al motor de reservas", "No hace falta"],
              ["Verificación del pago", "La hacés vos", "Automática al aprobarse"],
              ["Confirmación de la reserva", "Después de verificar", "Automática"],
              [
                "Confirmación fuera de horario",
                "Cuando verificás",
                "Sí, con el pago aprobado",
              ],
              ["Costos de cobro", "Según tu banco", "Según las tarifas de Mercado Pago"],
              ["Comisión de Nos Quedamos", "0%", "0%"],
              ["Plan", "Base y Pro", "Pro"],
            ]}
          />
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <article className="rounded-3xl bg-[#F5F8F9] p-7">
              <h3 className="text-xl">Conviene la transferencia si…</h3>
              <ul className="mt-4 space-y-2 text-[#47606A]">
                {[
                  "Tus huéspedes ya están acostumbrados a pagar así.",
                  "Preferís recibir la plata en tu banco.",
                  "Querés bajar los costos de cobro.",
                  "Tenés tiempo para verificar las acreditaciones.",
                  "Manejás pocas reservas.",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <Check size={18} className="mt-1 shrink-0 text-[#0095B3]" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-[#5B7078]">
                El huésped sube el comprobante en el motor de reservas, así no lo buscás entre
                chats. Antes de confirmar, verificá que la plata haya entrado.
              </p>
            </article>
            <article className="rounded-3xl bg-[#0B2A33] p-7 text-white">
              <h3 className="text-xl">Conviene Mercado Pago si…</h3>
              <ul className="mt-4 space-y-2 text-white/85">
                {[
                  "Querés aceptar pagos con tarjeta.",
                  "Te reservan fuera de horario.",
                  "Manejás varias unidades.",
                  "Querés que las reservas se confirmen solas.",
                  "Querés dedicarle menos tiempo a lo administrativo.",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <Check size={18} className="mt-1 shrink-0 text-[#22D3EE]" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm text-white/60">
                Es especialmente práctico en temporada alta, cuando llegan más consultas y
                pagos.
              </p>
            </article>
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Por qué conviene ofrecer las dos opciones?
            </h2>
            <p className={body}>
              Cada huésped tiene su forma de pagar. Ofrecer las dos hace que nadie se quede sin
              reservar por el medio de pago.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                [
                  "Una familia que paga con tarjeta",
                  "Encuentra una cabaña libre para las vacaciones y paga la seña desde el celular. Recibe la confirmación cuando se aprueba el pago.",
                ],
                [
                  "Una pareja que prefiere transferir",
                  "Elige fechas y unidad, transfiere y sube el comprobante. Vos verificás la acreditación y confirmás.",
                ],
                [
                  "Alguien que reserva de madrugada",
                  "A la una de la mañana encuentra disponibilidad y paga la seña. Si el pago se aprueba, se va a dormir con la reserva confirmada.",
                ],
              ].map(([t, d]) => (
                <article key={t} className="rounded-3xl bg-white p-6">
                  <h3 className="text-lg">{t}</h3>
                  <p className="mt-2 text-[#47606A]">{d}</p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-[#47606A]">
              Con el plan Pro ofrecés las dos opciones en el mismo motor de reservas.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cuánto cobra Mercado Pago por recibir una seña?
          </h2>
          <p className={body}>
            Mercado Pago cobra una tarifa por procesar los pagos online. El costo depende de la
            modalidad de cobro, el plazo en que elegís disponer de la plata, el medio de pago,
            la financiación si la hay y las condiciones comerciales y fiscales de tu cuenta.
            Antes de empezar, revisá los costos vigentes en tu cuenta de Mercado Pago.
          </p>
          <h3 className="mt-10 text-xl">¿Sobre qué importe se calcula?</h3>
          <p className="mt-3 text-[#47606A]">
            Si por Mercado Pago cobrás solo la seña, el costo se calcula sobre la seña. El
            saldo que se paga después por otro medio no forma parte de esa operación.
          </p>
          <Table
            head={["Concepto", "Importe"]}
            rows={[
              ["Valor total de la estadía", "$500.000"],
              ["Seña (30%)", "$150.000"],
              ["Cobrado con Mercado Pago", "$150.000"],
              ["Saldo pendiente", "$350.000"],
            ]}
          />
          <h3 className="mt-10 text-xl">¿Nos Quedamos cobra una comisión extra?</h3>
          <p className="mt-3 text-[#47606A]">
            No. Nos Quedamos cobra un abono mensual fijo y 0% de comisión por reserva. Los
            costos de Mercado Pago son aparte del abono. Para comparar una comisión por estadía
            contra un abono fijo, usá la calculadora de nuestra guía de{" "}
            {link("/motor-de-reservas-sin-comisiones", "motores de reservas sin comisiones")}.
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Cuándo recibís la plata de una reserva pagada con Mercado Pago?
            </h2>
            <p className={body}>
              La aprobación del pago y la plata disponible son dos momentos distintos. Con el
              pago aprobado, Nos Quedamos confirma la reserva. Cuándo podés usar el dinero
              depende de las condiciones de acreditación de tu cuenta de Mercado Pago.
            </p>
            <Table
              head={["Estado", "Qué significa"]}
              rows={[
                ["Pago pendiente", "Mercado Pago todavía lo está procesando."],
                ["Pago aprobado", "La reserva se confirma automáticamente."],
                ["Pago rechazado", "No se concretó: la reserva no se confirma."],
                ["Dinero disponible", "Lo usás según las condiciones de tu cuenta."],
              ]}
            />
            <p className={note}>
              Por eso podés tener una reserva confirmada con la plata todavía pendiente de
              disponibilidad.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Qué pasa si el huésped cancela?
          </h2>
          <p className={body}>
            Cada alojamiento define sus condiciones de cancelación, respetando la normativa
            vigente: devolución total o parcial de la seña, cambio de fechas, crédito para una
            estadía futura o retención de la seña cuando las condiciones y la ley lo permiten.
            Por ejemplo, con una seña de $120.000:
          </p>
          <Table
            head={["Cancelación", "Política de ejemplo", "A devolver"]}
            rows={[
              ["15 días antes o más", "Devolución del 100%", "$120.000"],
              ["Entre 7 y 14 días antes", "Devolución del 50%", "$60.000"],
              [
                "Menos de 7 días antes",
                "Reprogramación según disponibilidad",
                "Según lo acordado",
              ],
            ]}
          />
          <p className={note}>
            Ejemplo ilustrativo. Las condiciones se definen y se informan antes del pago,
            respetando los derechos del consumidor.
          </p>
          <h3 className="mt-10 text-xl">
            ¿Cómo se devuelve una seña cobrada con Mercado Pago?
          </h3>
          <ol className="mt-4 space-y-2 text-[#47606A]">
            {[
              "Identificá la reserva que se cancela.",
              "Revisá las condiciones de cancelación que aceptó el huésped.",
              "Buscá el pago en tu cuenta de Mercado Pago.",
              "Hacé la devolución total o parcial que corresponda desde Mercado Pago.",
              "Avisale al huésped y cancelá la reserva en tu panel para liberar las fechas.",
            ].map((t, i) => (
              <li key={t} className="flex gap-3">
                <span className="font-bold text-[#0095B3]">{i + 1}.</span> {t}
              </li>
            ))}
          </ol>
          <p className="mt-4 text-[#47606A]">
            Cuánto tarda el reintegro depende del medio de pago, del banco y de Mercado Pago.{" "}
            <strong className="text-[#0B2A33]">
              Cancelar la reserva y devolver la plata son dos pasos distintos:
            </strong>{" "}
            verificá que se hayan hecho los dos. Si la seña fue por transferencia, devolvela
            por el medio acordado y guardá el comprobante.
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                ¿Qué tiene que saber el huésped antes de pagar?
              </h2>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2">
                {[
                  "El precio total de la estadía",
                  "Cuánto paga de seña",
                  "El saldo pendiente",
                  "Cuándo y cómo paga el saldo",
                  "Las condiciones de cancelación",
                  "Si puede cambiar las fechas",
                  "La política de devolución",
                  "Los horarios de ingreso y salida",
                ].map((t) => (
                  <li key={t} className="flex gap-2 rounded-2xl bg-white px-4 py-3">
                    <Check size={18} className="mt-0.5 shrink-0 text-[#0095B3]" /> {t}
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[#47606A]">
                Cuanto más claras las condiciones desde el principio, menos dudas después.
                Cuando configuramos tu motor de reservas, te ayudamos a cargar tarifas y
                políticas.
              </p>
            </div>
            <div>
              <h2 className={h2} style={display}>
                ¿Qué porcentaje de seña conviene pedir?
              </h2>
              <p className={body}>
                Depende de tu política, de la anticipación y de la época del año. En Nos
                Quedamos lo definís vos, como porcentaje de la estadía. Para una estadía de
                $400.000:
              </p>
              <Table
                head={["Seña", "Pago inicial", "Saldo"]}
                rows={[10, 20, 30, 40, 50].map((p) => [
                  p + "%",
                  ars(4000 * p),
                  ars(400000 - 4000 * p),
                ])}
              />
              <p className="mt-4 text-[#47606A]">
                Una seña baja facilita que el huésped reserve. Una alta asegura más compromiso
                y deja menos saldo para el final. Pensá en tu demanda, en qué tan fácil es
                volver a ocupar las fechas si cancelan y en tus condiciones de devolución.
              </p>
            </div>
          </div>
        </section>

        <section id="simulador" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Calculá cuánto cobrar de seña
          </h2>
          <p className={body + " max-w-3xl"}>
            Probá con el precio de tus unidades. Si sabés el costo de cobro de tu cuenta de
            Mercado Pago, sumalo para ver cuánto te queda de cada seña.
          </p>
          <div className="mt-8">
            <DepositSimulator cta={cta} />
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Se puede cobrar con Mercado Pago sin tener sitio web?
            </h2>
            <p className={body}>
              Sí. Con Nos Quedamos tenés tu propio motor de reservas con Mercado Pago sin armar
              un sitio ni contratar un programador. Nosotros hacemos la configuración inicial y
              te acompañamos en la puesta en marcha. Después compartís el enlace en Instagram,
              WhatsApp, Facebook, Google Maps, tus campañas o tu sitio actual, si tenés. El
              plan Pro incluye además un dominio .com.ar configurado por nosotros.
            </p>
            <p className={body}>
              Si manejás varias unidades, mirá cómo funciona nuestro{" "}
              {link("/motor-de-reservas-para-cabanas", "motor de reservas para cabañas")}.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Qué plan incluye Mercado Pago?
          </h2>
          <p className={body}>
            Mercado Pago está en el plan Pro. Los dos planes reciben señas por transferencia.
          </p>
          <Table
            head={["Función", "Base", "Pro"]}
            rows={[
              ["Precio mensual", ars(plans.base.price), ars(plans.pro.price)],
              ["Señas por transferencia", "✓", "✓"],
              ["Carga de comprobantes", "✓", "✓"],
              ["Cobro con Mercado Pago", "—", "✓"],
              ["Confirmación automática con Mercado Pago", "—", "✓"],
              ["Comisión por reserva de Nos Quedamos", "0%", "0%"],
              ["Configuración inicial sin costo", "✓", "✓"],
              ["Atención directa por WhatsApp", "✓", "✓"],
            ]}
          />
          <p className={body}>
            Por {ars(plans.pro.price - plans.base.price)} más por mes, el plan Pro suma Mercado
            Pago, sincronización con Airbnb y Booking, 4 diseños a elección, dominio .com.ar
            incluido y reseñas de Google. Probalo 15 días gratis con todo incluido.
          </p>
          <div className="mt-8">
            <Cta link={cta} />
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre reservas con Mercado Pago
          </h2>
          <div className="mt-8 divide-y divide-black/10">
            {faqs.map(([q, a]) => (
              <div key={q} className="py-6">
                <h3 className="text-lg">{q}</h3>
                <p className="mt-2 leading-relaxed text-[#47606A]">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#0B2A33] text-white">
          <div className="mx-auto max-w-4xl px-5 py-20 text-center">
            <h2 className="text-4xl leading-tight sm:text-5xl" style={display}>
              Cobrá señas online y recibí reservas confirmadas a cualquier hora
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Dejá que tus huéspedes elijan cómo pagar y guardá tu tiempo para recibirlos
              cuando lleguen. Transferencias, tarjeta y confirmación automática con Mercado
              Pago. Nosotros te lo dejamos funcionando.
            </p>
            <div className="mt-8">
              <Cta link={cta} light />
            </div>
            <p className="mt-4 text-sm text-white/60">
              Todas las funciones del plan Pro · Sin comisión por reserva · Sin instalación ni
              permanencia
            </p>
            <p className="mt-10 text-xs text-white/40">Actualizado en diciembre de 2026.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
