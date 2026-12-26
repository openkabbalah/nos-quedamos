import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Check, Minus } from "lucide-react"
import {
  JsonLd,
  breadcrumbJsonLd,
  organizationJsonLd,
  webPageJsonLd,
  SiteFooter,
  SiteHeader,
  MarketingExitLink,
  ars,
  contact,
  display,
  faqJsonLd,
  landingTheme,
  plans,
  site,
  softwareJsonLd,
  trialText,
} from "@/components/landing/site"

const path = "/motor-de-reservas-para-cabanas"

export const metadata: Metadata = {
  title: "Motor de reservas para cabañas en Argentina | Nos Quedamos",
  description:
    "Recibí reservas directas para tus cabañas sin comisiones. Cobrá señas con Mercado Pago y sincronizá Airbnb y Booking. Desde $49.000 por mes. Probalo gratis.",
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Motor de reservas para cabañas sin comisiones | Nos Quedamos",
    description:
      "Tus huéspedes consultan disponibilidad, ven el precio final y pagan la seña online. Vos recibís la reserva confirmada. Te lo dejamos funcionando.",
    url: site + path,
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "article",
  },
}

const consultas = [
  "¿Tenés disponibilidad para el próximo fin de semana?",
  "¿Cuánto sale para dos adultos y dos chicos?",
  "¿Qué cabaña tienen libre?",
  "¿Me pasás fotos?",
  "¿Cuánto tengo que transferir para reservar?",
  "¿Te llegó el comprobante?",
]

const pasos = [
  [
    "El huésped elige las fechas",
    "Entra desde el celular, elige la fecha de llegada, la de salida y la cantidad de huéspedes.",
  ],
  [
    "Ve las cabañas disponibles",
    "Ve las unidades libres para esas fechas, sus fotos, sus características y el precio final de la estadía.",
  ],
  [
    "Paga la seña",
    "Por transferencia bancaria, subiendo el comprobante, o con tarjeta por Mercado Pago si tenés el plan Pro.",
  ],
  [
    "Recibís la reserva",
    "La reserva queda registrada en tu panel. Con Mercado Pago se confirma sola cuando se aprueba el pago. Si paga por transferencia, verificás la acreditación y confirmás.",
  ],
  [
    "Se actualiza tu calendario",
    "Las fechas quedan ocupadas en tu motor de reservas. Con el plan Pro también se sincronizan con Airbnb y Booking por iCal.",
  ],
] as const

const funciones = [
  ["Calendario de reservas", "Mirá la ocupación de todas tus unidades en un solo lugar."],
  [
    "Tarifas por temporada",
    "Precios para vacaciones, fines de semana largos y temporada baja.",
  ],
  ["Señas por transferencia", "El dinero entra en tu cuenta y ves los comprobantes."],
  ["Mercado Pago", "Cobrá con tarjeta y confirmá reservas automáticamente.", true],
  [
    "Sincronización con Airbnb y Booking",
    "Calendarios actualizados y menos riesgo de reservas dobles.",
    true,
  ],
  ["Promociones y cupones", "Descuentos para atraer huéspedes o invitarlos a volver."],
  ["Fichas de huéspedes", "La información de quienes se alojan, ordenada."],
  ["Avisos automáticos por mail", "Confirmaciones, recordatorios y pedidos de reseña."],
  ["Informes", "El rendimiento de tu alojamiento, mes a mes."],
  ["Equipo con permisos", "Compartí la administración con quienes trabajan con vos."],
] as const

const comparacion: [string, string, string][] = [
  ["Reservas mensuales", "10", "10"],
  ["Facturación", "$3.000.000", "$3.000.000"],
  ["Comisión por reserva", "15%", "0%"],
  ["Costo mensual", "$450.000", "$79.000"],
  ["Ingreso después de esos costos", "$2.550.000", "$2.921.000"],
]

const tabla: [string, boolean | string, boolean | string][] = [
  ["Precio mensual", ars(plans.base.price), ars(plans.pro.price)],
  ["Comisión por reserva", "0%", "0%"],
  ["Motor de reservas con tu marca", true, true],
  ["Calendario de reservas", true, true],
  ["Señas por transferencia", true, true],
  ["Tarifas por temporada", true, true],
  ["Promociones y cupones", true, true],
  ["Informes y fichas de huéspedes", true, true],
  ["Equipo con permisos", true, true],
  ["Avisos automáticos por mail", true, true],
  ["Atención por WhatsApp", true, true],
  ["4 diseños a elección", false, true],
  ["Cobro con Mercado Pago", false, true],
  ["Sincronización con Airbnb y Booking", false, true],
  ["Dominio .com.ar incluido", false, true],
  ["Reseñas de Google", false, true],
  ["Costo de instalación", "$0", "$0"],
  ["Permanencia mínima", "Sin permanencia", "Sin permanencia"],
]

const tipos = [
  "Complejos de cabañas",
  "Bungalows turísticos",
  "Posadas familiares",
  "Pequeños apart hoteles",
  "Departamentos de alquiler temporario",
  "Alojamientos de turismo rural",
]

const configuramos = [
  "Cargamos las fotos de tu alojamiento.",
  "Configuramos cada cabaña y su capacidad.",
  "Cargamos las tarifas y temporadas.",
  "Definimos tus políticas de reserva y cancelación.",
  "Personalizamos el motor de reservas con tu marca.",
  "Configuramos las integraciones de tu plan.",
]

const faqs = [
  [
    "¿Cuál es un buen motor de reservas para cabañas en Argentina?",
    "Nos Quedamos es una opción para complejos de cabañas, bungalows y posadas que quieren recibir reservas directas sin comisiones, cobrar señas en pesos argentinos y sincronizar su disponibilidad con Airbnb y Booking.",
  ],
  [
    "¿Cuánto cuesta un motor de reservas para cabañas en Argentina?",
    "Nos Quedamos cuesta $49.000 por mes en el plan Base y $79.000 por mes en el plan Pro. Los dos incluyen la instalación sin costo, no cobran comisión por reserva y no tienen permanencia mínima.",
  ],
  [
    "¿Puedo recibir reservas directas sin pagar comisiones?",
    "Sí. Nos Quedamos cobra un abono mensual fijo y 0% de comisión por reserva directa. Si usás Mercado Pago, se aplican los costos propios del procesamiento del pago.",
  ],
  [
    "¿Puedo cobrar señas con Mercado Pago?",
    "Sí. El plan Pro permite cobrar señas con tarjeta por Mercado Pago y confirmar la reserva automáticamente cuando se aprueba el pago. Los dos planes permiten recibir señas por transferencia bancaria.",
  ],
  [
    "¿Puedo sincronizar mis cabañas con Airbnb y Booking?",
    "Sí. El plan Pro sincroniza la disponibilidad con Airbnb y Booking por iCal. La actualización es periódica y ayuda a reducir el riesgo de reservas dobles.",
  ],
  [
    "¿Necesito tener un sitio web o conocimientos técnicos?",
    "No. Nos Quedamos incluye un motor de reservas con la marca de tu alojamiento. El equipo se encarga de configurarlo y el plan Pro también incluye un dominio .com.ar.",
  ],
] as const

function Cta({ link, light }: { link: string; light?: boolean }) {
  return (
    <a
      href={link}
      className={
        "inline-flex items-center gap-2 rounded-full px-7 py-4 font-semibold " +
        (light
          ? "bg-primary text-[#05333D]"
          : "bg-primary text-[#05333D] shadow-lg shadow-primary/30")
      }
    >
      Probalo 15 días gratis <ArrowRight size={18} />
    </a>
  )
}

function Cell({ v }: { v: boolean | string }) {
  if (v === true)
    return <Check size={18} className="mx-auto text-[#0095B3]" aria-label="Incluido" />
  if (v === false)
    return <Minus size={18} className="mx-auto text-[#B0B0B0]" aria-label="No incluido" />
  return <>{v}</>
}

const h2 = "text-3xl leading-tight sm:text-4xl"
const body = "mt-4 text-lg leading-relaxed text-[#47606A]"

export default function MotorParaCabanas() {
  const link = contact(trialText)
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={faqJsonLd(faqs)} />
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webPageJsonLd(path, metadata.title as string, metadata.description!)} />
      <JsonLd data={breadcrumbJsonLd(path, "Motor de reservas para cabañas")} />
      <SiteHeader
        cta={link}
        nav={[
          ["#como-funciona", "Cómo funciona"],
          ["#ahorro", "Ahorro"],
          ["#precios", "Precios"],
          ["#preguntas", "Preguntas"],
        ]}
      />

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-16 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
              <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Motor de reservas
              para cabañas
            </nav>
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
              Motor de reservas para cabañas en Argentina
            </h1>
            <p className={body}>
              Recibí reservas directas las 24 horas, cobrá señas online y administrá todas tus
              cabañas desde un solo lugar, sin pagar comisiones por reserva.
            </p>
            <p className={body}>
              Nos Quedamos es un motor de reservas para dueños de cabañas, bungalows y posadas
              de Argentina que quieren simplificar su trabajo y depender menos de las
              plataformas intermediarias. Tus huéspedes eligen las fechas, ven qué unidades
              están libres, el precio final y pagan la seña desde el celular.{" "}
              <strong className="text-[#0B2A33]">Nosotros te lo dejamos funcionando.</strong>
            </p>
            <div className="mt-8">
              <Cta link={link} />
            </div>
            <p className="mt-5 text-sm text-[#5B7078]">
              Desde $49.000 por mes · Sin comisión por reserva · Sin costo de instalación ni
              permanencia
            </p>
          </div>
          <div className="overflow-hidden rounded-[2rem] shadow-2xl shadow-black/15">
            <Image
              priority
              src="/alma-calma/p153.jpg"
              alt="Bungalows de Alma Calma, alojamiento que usa Nos Quedamos en Agua de Oro, Córdoba"
              width={1400}
              height={1050}
              className="aspect-[4/3.6] w-full object-cover"
            />
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                ¿Qué es un motor de reservas para cabañas?
              </h2>
              <p className={body}>
                Es una herramienta que permite que los huéspedes consulten disponibilidad,
                conozcan las tarifas y reserven directamente con el alojamiento por internet.
              </p>
              <p className={body}>
                Con Nos Quedamos, cada complejo tiene su propio motor de reservas, con sus
                fotos, logo, colores, tarifas y políticas. Lo compartís en Instagram, WhatsApp,
                Facebook, Google Maps o en tu sitio web. Cada reserva directa queda en tu
                calendario y la seña va directo a tu cuenta.
              </p>
            </div>
            <div>
              <h2 className={h2} style={display}>
                ¿Seguís respondiendo las mismas consultas todos los días?
              </h2>
              <ul className="mt-5 grid gap-2">
                {consultas.map((c) => (
                  <li
                    key={c}
                    className="w-fit rounded-2xl rounded-bl-sm bg-white px-4 py-2.5 text-[#0B2A33] shadow-sm"
                  >
                    {c}
                  </li>
                ))}
              </ul>
              <p className={body}>
                Responder cada consulta, revisar el calendario, calcular el precio y controlar
                los pagos lleva tiempo. Y muchas veces, después de todo ese ida y vuelta, la
                persona termina reservando en otro lado.
              </p>
              <p className={body}>
                Con Nos Quedamos compartís un solo enlace y el huésped resuelve casi todo por
                su cuenta. Vos seguís atendiendo a quien lo necesite, pero dejás de repetir lo
                mismo todos los días.
              </p>
            </div>
          </div>
        </section>

        <section id="como-funciona" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cómo funciona Nos Quedamos?
          </h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-5">
            {pasos.map(([t, d], i) => (
              <li key={t} className="rounded-3xl bg-[#F5F8F9] p-6">
                <span className="text-4xl text-[#0095B3]" style={display}>
                  {i + 1}
                </span>
                <h3 className="mt-3 text-lg">{t}</h3>
                <p className="mt-2 text-[#47606A]">{d}</p>
              </li>
            ))}
          </ol>
          <p className="mt-8 text-lg text-[#47606A]">
            Conocé cómo funciona nuestro{" "}
            <Link
              href="/motor-de-reservas-mercado-pago"
              className="font-semibold text-[#0095B3] underline underline-offset-4"
            >
              motor de reservas con Mercado Pago
            </Link>{" "}
            y cómo se confirma la reserva sola cuando se aprueba la seña.
          </p>
          <div className="mt-10">
            <Cta link={link} />
          </div>
        </section>

        <section className="border-y border-black/5 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className={h2} style={display}>
              Todo lo que necesitás para administrar tus cabañas
            </h2>
            <div className="mt-8 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-black/10 text-sm text-[#5B7078]">
                    <th className="py-3 pr-4 font-semibold">Función</th>
                    <th className="py-3 font-semibold">¿Para qué te sirve?</th>
                  </tr>
                </thead>
                <tbody>
                  {funciones.map(([f, d, pro]) => (
                    <tr key={f} className="border-b border-black/5">
                      <td className="py-3.5 pr-4 font-semibold">
                        {f}
                        {pro && (
                          <span className="ml-2 rounded-full bg-[#E6FBFE] px-2 py-0.5 text-xs text-[#075E6E]">
                            Pro
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 text-[#47606A]">{d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-sm text-[#5B7078]">
              Mercado Pago y la sincronización con Airbnb y Booking están en el plan Pro.
            </p>
          </div>
        </section>

        <section id="ahorro" className="scroll-mt-20 bg-[#0B2A33] text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                ¿Cuánto podés ahorrar recibiendo reservas directas?
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/80">
                Supongamos que tenés un complejo de 5 cabañas y conseguís 10 reservas por mes
                de $300.000 cada una: $3.000.000 en reservas. Con una comisión del 15%,
                pagarías $450.000 en comisiones ese mes.
              </p>
              <p className="mt-6 text-3xl text-[#22D3EE]" style={display}>
                Ahorro posible: $371.000 por mes
              </p>
              <p className="mt-2 text-white/80">
                Sostenido durante 12 meses, la diferencia sería de $4.452.000.
              </p>
              <p className="mt-4 text-white/80">
                Con solo dos reservas directas de $300.000 que antes pagaban un 15%, evitás
                $90.000 en comisiones: más que el abono mensual del plan Pro.
              </p>
              <p className="mt-6 text-white/80">
                ¿Querés calcular cuánto podrías ahorrar y cómo conseguir más reservas directas?
                Conocé nuestro{" "}
                <Link
                  href="/motor-de-reservas-sin-comisiones"
                  className="font-semibold text-[#22D3EE] underline underline-offset-4"
                >
                  motor de reservas sin comisiones
                </Link>
                .
              </p>
            </div>
            <div>
              <div className="overflow-x-auto rounded-3xl bg-white/10 p-6">
                <table className="w-full min-w-[420px] text-left">
                  <thead>
                    <tr className="border-b border-white/15 text-sm text-white/70">
                      <th className="py-3 pr-3 font-semibold">Concepto</th>
                      <th className="py-3 pr-3 text-right font-semibold">
                        Plataforma con 15%
                      </th>
                      <th className="py-3 text-right font-semibold">Nos Quedamos Pro</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparacion.map(([c, a, b]) => (
                      <tr key={c} className="border-b border-white/10">
                        <td className="py-3 pr-3">{c}</td>
                        <td className="py-3 pr-3 text-right text-white/80">{a}</td>
                        <td className="py-3 text-right font-semibold">{b}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-white/60">
                Ejemplo ilustrativo en pesos argentinos. Las comisiones dependen de cada
                plataforma y contrato. El cálculo supone que conseguís las mismas reservas de
                forma directa y no contempla costos de procesamiento de pagos, publicidad ni
                impuestos.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <h2 className={h2} style={display}>
              ¿Puedo seguir usando Airbnb y Booking?
            </h2>
            <p className={body}>
              Sí. Podés seguir publicando tus cabañas en Airbnb y Booking mientras armás tu
              propio canal de reservas directas. El plan Pro sincroniza los calendarios por
              iCal: cuando entra una reserva en un canal conectado, esas fechas se bloquean en
              los demás.
            </p>
            <ul className="mt-5 space-y-2">
              {[
                "Menos riesgo de reservas dobles.",
                "No tenés que actualizar cada plataforma a mano.",
                "Seguís aprovechando la visibilidad de Airbnb y Booking.",
                "Las reservas directas no le pagan comisión a nadie.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check size={20} className="mt-0.5 shrink-0 text-[#0095B3]" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-[#5B7078]">
              La actualización por iCal es periódica y puede tener demoras según cada
              plataforma. Mirá paso a paso cómo{" "}
              <Link
                href="/sincronizar-airbnb-booking"
                className="font-semibold text-[#0095B3] underline underline-offset-4"
              >
                sincronizar Airbnb y Booking
              </Link>
              .
            </p>
          </div>
          <div>
            <h2 className={h2} style={display}>
              Pensado para complejos chicos y medianos
            </h2>
            <p className={body}>
              Nos Quedamos está pensado para alojamientos de 2 a 15 unidades, atendidos por sus
              propios dueños.
            </p>
            <ul className="mt-5 grid grid-cols-2 gap-2">
              {tipos.map((t) => (
                <li key={t} className="rounded-2xl bg-[#F5F8F9] px-4 py-3 text-[#0B2A33]">
                  {t}
                </li>
              ))}
            </ul>
            <p className={body}>
              Tres cabañas en Traslasierra, seis bungalows en Sierras Chicas o una posada en
              Calamuchita: lo manejás sin conocimientos técnicos, con precios en pesos y
              atención directa por WhatsApp con el equipo que lo desarrolla. Si estás en las
              sierras, mirá nuestro{" "}
              <Link
                href="/motor-de-reservas-cabanas-cordoba"
                className="font-semibold text-[#0095B3] underline underline-offset-4"
              >
                motor de reservas para cabañas en Córdoba
              </Link>
              .
            </p>
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">
              {["p170", "p125", "p169", "p121"].map((f) => (
                <Image
                  key={f}
                  src={"/alma-calma/" + f + ".jpg"}
                  alt="Alma Calma, Agua de Oro"
                  width={600}
                  height={600}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              ))}
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide text-[#0095B3]">
                Alojamiento real
              </p>
              <h2 className={"mt-2 " + h2} style={display}>
                Alma Calma · Agua de Oro, Córdoba
              </h2>
              <p className={body}>
                Alma Calma es un alojamiento de bungalows en Agua de Oro, en las Sierras Chicas
                de Córdoba, que usa Nos Quedamos para recibir reservas directas. Recorré su
                motor de reservas: mirá las unidades y las fotos, y probá distintas fechas para
                ver la disponibilidad y los precios.
              </p>
              <MarketingExitLink
                href="/alma-calma"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B2A33] px-6 py-3 font-semibold text-white"
              >
                Ver el motor de reservas de Alma Calma <ArrowRight size={17} />
              </MarketingExitLink>
            </div>
          </div>
        </section>

        <section id="precios" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
          <h2 className={"text-center " + h2} style={display}>
            ¿Cuánto cuesta un motor de reservas para cabañas?
          </h2>
          <p className="mt-3 text-center text-lg text-[#47606A]">
            Dos planes con abono mensual fijo en pesos. En los dos, la comisión por reserva es
            0%.
          </p>
          <div className="mt-10 overflow-x-auto rounded-3xl ring-1 ring-black/10">
            <table className="w-full min-w-[480px] text-left">
              <thead>
                <tr className="bg-[#F5F8F9]">
                  <th className="px-5 py-4 font-semibold">Característica</th>
                  <th className="px-5 py-4 text-center font-semibold">Base</th>
                  <th className="px-5 py-4 text-center font-semibold">Pro</th>
                </tr>
              </thead>
              <tbody>
                {tabla.map(([c, b, p]) => (
                  <tr key={c} className="border-t border-black/5">
                    <td className="px-5 py-3">{c}</td>
                    <td className="px-5 py-3 text-center">
                      <Cell v={b} />
                    </td>
                    <td className="px-5 py-3 text-center">
                      <Cell v={p} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <article className="rounded-3xl bg-[#F5F8F9] p-7">
              <h3 className="text-xl">Plan Base · {ars(plans.base.price)} por mes</h3>
              <p className="mt-2 text-[#47606A]">
                Ideal si recibís la mayoría de las consultas por WhatsApp e Instagram, cobrás
                señas por transferencia y querés dejar de anotar las reservas en un cuaderno o
                una planilla.
              </p>
            </article>
            <article className="rounded-3xl bg-[#0B2A33] p-7 text-white">
              <h3 className="text-xl">Plan Pro · {ars(plans.pro.price)} por mes</h3>
              <p className="mt-2 text-white/80">
                Ideal si también trabajás con Airbnb o Booking, querés cobrar con tarjeta,
                automatizar la confirmación de los pagos y tener tu propio dominio .com.ar.
              </p>
            </article>
          </div>
          <p className="mt-6 text-center text-[#47606A]">
            Pagando el año de cualquiera de los dos planes, te regalamos dos meses.
          </p>
          <div className="mt-10 rounded-3xl bg-[#0B2A33] p-8 text-white">
            <h3 className="text-2xl" style={display}>
              Programa Fundadores
            </h3>
            <p className="mt-2 text-white/80">
              Los primeros 10 alojamientos tienen 30% de descuento de por vida: Base a{" "}
              {ars(plans.base.founder)} y Pro a {ars(plans.pro.founder)} por mes. Sujeto a
              cupos disponibles.
            </p>
            <div className="mt-6">
              <Cta link={link} light />
            </div>
            <p className="mt-3 text-sm text-white/70">
              Durante la prueba usás todas las funciones del plan Pro.
            </p>
            <p className="mt-5 text-white/90">
              ¿Estás comparando proveedores? Conocé qué evaluar al buscar{" "}
              <Link
                className="font-semibold underline underline-offset-4"
                href="/alternativas-a-bamo"
              >
                alternativas a BAMO
              </Link>{" "}
              para tu complejo de cabañas.
            </p>
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <h2 className={h2} style={display}>
              Te lo dejamos funcionando
            </h2>
            <p className={body + " max-w-2xl"}>
              Administrar un complejo de cabañas ya lleva bastante trabajo. Por eso nuestro
              equipo se ocupa de la configuración inicial de tu motor de reservas.
            </p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {configuramos.map((t) => (
                <li key={t} className="flex gap-3 rounded-2xl bg-white p-5">
                  <Check size={20} className="mt-0.5 shrink-0 text-[#0095B3]" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-[#47606A]">
              Cuando está listo, recibís tu enlace para compartirlo con tus huéspedes. Sin
              costo de instalación y con atención directa por WhatsApp.
            </p>
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre motores de reservas para cabañas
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
              Empezá a recibir reservas directas para tus cabañas
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Menos tiempo respondiendo consultas repetidas, menos trabajo administrativo y más
              control sobre tus reservas. Probá Nos Quedamos 15 días con todo el plan Pro.
            </p>
            <div className="mt-8">
              <Cta link={link} light />
            </div>
            <p className="mt-4 text-sm text-white/60">
              Sin comisión por reserva · Sin costo de instalación · Sin permanencia
            </p>
            <p className="mt-10 text-xs text-white/40">Actualizado en diciembre de 2026.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
