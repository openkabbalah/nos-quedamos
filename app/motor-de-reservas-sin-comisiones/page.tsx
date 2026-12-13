import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Check, X } from "lucide-react"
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
import { CommissionCalculator } from "@/components/landing/commission-calculator"

const path = "/motor-de-reservas-sin-comisiones"
const title = "Motor de reservas sin comisiones en Argentina | Nos Quedamos"
const description =
  "Conseguí reservas directas sin pagar comisiones por reserva. Aprovechá Instagram, WhatsApp y Google Maps para recibir huéspedes. Desde $49.000 por mes."

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Recibí reservas directas sin pagar comisiones | Nos Quedamos",
    description:
      "Calculá cuánto podés ahorrar en comisiones de Booking y Airbnb con tu propio motor de reservas. Abono fijo en pesos y 15 días de prueba gratis.",
    url: site + path,
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "article",
  },
}

const h2 = "text-3xl leading-tight sm:text-4xl"
const body = "mt-4 text-lg leading-relaxed text-[#484848]"
const note = "mt-3 text-sm leading-relaxed text-[#717171]"

function Table({
  head,
  rows,
  strong,
}: {
  head: readonly string[]
  rows: readonly (readonly string[])[]
  strong?: number
}) {
  return (
    <div className="mt-8 overflow-x-auto rounded-3xl ring-1 ring-black/10">
      <table className="w-full min-w-[520px]">
        <thead>
          <tr className="bg-[#F7F7F7] text-sm">
            {head.map((h, i) => (
              <th
                key={h}
                className={
                  "px-5 py-3.5 font-semibold " + (i === 0 ? "text-left" : "text-right")
                }
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-black/5">
              {r.map((c, i) => (
                <td
                  key={i}
                  className={
                    "px-5 py-3 " +
                    (i === 0 ? "text-left" : "text-right") +
                    (i === strong ? " font-semibold" : "")
                  }
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="mt-5 rounded-2xl rounded-bl-sm bg-[#E7FCE3] px-5 py-4 whitespace-pre-line text-[#1F3B1A]">
      {children}
    </blockquote>
  )
}

function Cta({ link, light }: { link: string; light?: boolean }) {
  return (
    <a
      href={link}
      className={
        "inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-semibold text-[#05333D]" +
        (light ? "" : " shadow-lg shadow-primary/30")
      }
    >
      Probalo 15 días gratis <ArrowRight size={18} />
    </a>
  )
}

const faqs = [
  [
    "¿Existe un motor de reservas sin comisiones en Argentina?",
    "Sí. Nos Quedamos es un motor de reservas directas con un abono mensual fijo desde $49.000 y 0% de comisión por reserva. Está pensado para cabañas, bungalows, posadas y otros alojamientos de Argentina.",
  ],
  [
    "¿Cómo puedo recibir reservas sin pagar comisiones a Booking o Airbnb?",
    "Con un motor de reservas propio podés recibir reservas directas desde Instagram, WhatsApp, Google Maps o tu sitio web. Las reservas que llegan por Booking o Airbnb se gestionan respetando las condiciones de cada plataforma.",
  ],
  [
    "¿Cuánto puedo ahorrar con un motor de reservas sin comisiones?",
    "Con una comisión de referencia del 15%, cada $1.000.000 en reservas que conseguís de forma directa equivale a $150.000 en comisiones evitadas. Para el ahorro neto, descontá el abono y los demás costos.",
  ],
  [
    "¿Puedo seguir usando Booking y Airbnb si tengo un motor de reservas propio?",
    "Sí. Podés trabajar con los dos canales a la vez. El plan Pro de Nos Quedamos sincroniza los calendarios por iCal para reducir el riesgo de reservas dobles.",
  ],
  [
    "¿Nos Quedamos cobra comisión por cobrar con Mercado Pago?",
    "No. Nos Quedamos no cobra comisión por reserva ni suma un porcentaje por usar Mercado Pago. Mercado Pago puede aplicar sus propias tarifas de procesamiento según el medio de pago y tu cuenta.",
  ],
  [
    "¿Puedo ofrecer descuentos a huéspedes que vuelven a reservar?",
    "Sí. Nos Quedamos permite crear cupones y promociones para incentivar nuevas reservas directas. Podés ofrecerlos a tus clientes propios, con su consentimiento y respetando las condiciones de las plataformas de origen.",
  ],
] as const

export default function SinComisiones() {
  const link = contact(trialText)
  return (
    <div className="overflow-x-clip bg-white text-[#222]" style={landingTheme}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Motor de reservas sin comisiones")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={link}
        nav={[
          ["#comisiones", "Comisiones"],
          ["#calculadora", "Calculadora"],
          ["#canales", "Reservas directas"],
          ["#precios", "Precios"],
          ["#preguntas", "Preguntas"],
        ]}
      />

      <main>
        <section className="mx-auto max-w-4xl px-5 pt-10 pb-16 lg:pt-16">
          <nav aria-label="Ruta" className="text-sm text-[#717171]">
            <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Motor de reservas sin
            comisiones
          </nav>
          <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
            Motor de reservas sin comisiones para alojamientos en Argentina
          </h1>
          <p className={body}>
            Cada reserva directa que conseguís te deja más plata por la misma estadía. Con Nos
            Quedamos recibís reservas desde tu propio motor de reservas y pagás un abono
            mensual fijo en pesos, factures lo que factures.
          </p>
          <p className="mt-4 text-lg font-semibold">
            0% de comisión por reserva. Cobrás las señas directo en tu cuenta y, si querés,
            seguís trabajando con Booking y Airbnb.
          </p>
          <div className="mt-8">
            <Cta link={link} />
          </div>
          <p className="mt-5 text-sm text-[#717171]">
            Desde $49.000 por mes · Sin costo de instalación · Sin permanencia
          </p>
        </section>

        <section id="comisiones" className="scroll-mt-20 bg-[#F7F7F7]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Cuánto estás pagando en comisiones por tus reservas?
            </h2>
            <p className={body}>
              Es fácil mirar cuánto facturaste en el mes y perder de vista cuánto de esa plata
              quedó en las plataformas. Una comisión del 15% significa que, por cada $100.000
              que facturás por ese canal, $15.000 se van en comisiones. En temporada alta, esa
              diferencia es una parte importante de tus ingresos.
            </p>
            <Table
              head={["Valor de la reserva", "Comisión del 15%", "Comisión del 15,5%"]}
              rows={[100000, 200000, 350000, 500000, 750000, 1000000].map((v) => [
                ars(v),
                ars(v * 0.15),
                ars(v * 0.155),
              ])}
            />
            <p className={note}>
              Porcentajes de referencia. La comisión efectiva de Booking y Airbnb depende del
              alojamiento, el contrato y la modalidad de cobro.
            </p>
          </div>
        </section>

        <section id="calculadora" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Calculá cuánto podrías ahorrar en comisiones
          </h2>
          <p className={body + " max-w-3xl"}>
            Mové los valores con los números de tu alojamiento. El cálculo: comisiones evitadas
            = reservas que pasan a directas × valor promedio × comisión, menos el abono y tus
            otros costos.
          </p>
          <div className="mt-8">
            <CommissionCalculator cta={link} />
          </div>
          <p className={note}>
            Ejemplo de partida: 15 reservas por mes de $350.000, con 15% de comisión. Si el 40%
            pasa a reserva directa (6 reservas), evitás $315.000 en comisiones; descontando el
            plan Pro quedan $236.000 por mes, unos $2.832.000 al año.
          </p>
        </section>

        <section className="border-y border-black/5 bg-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 md:grid-cols-3">
            <div className="md:col-span-3">
              <h2 className={h2} style={display}>
                ¿Cuánto cobran Booking y Airbnb por reserva?
              </h2>
            </div>
            <article className="rounded-3xl bg-[#F7F7F7] p-7">
              <h3 className="text-xl">Booking</h3>
              <p className="mt-3 text-[#484848]">
                Cobra una comisión sobre cada reserva que genera, que suele rondar el 15%. Con
                ese porcentaje, una reserva de $400.000 te cuesta $60.000. El valor exacto
                figura en las condiciones de tu cuenta, y los programas de visibilidad pueden
                aumentarlo.
              </p>
            </article>
            <article className="rounded-3xl bg-[#F7F7F7] p-7">
              <h3 className="text-xl">Airbnb</h3>
              <p className="mt-3 text-[#484848]">
                Desde fines de 2025 pasó a una tarifa única que se descuenta de lo que cobra el
                anfitrión: un 15,5% del precio en la mayoría de los países, y en 2026 la
                extendió a casi todos los anfitriones fuera de Europa. Una reserva de $400.000
                representa $62.000.
              </p>
            </article>
            <article className="rounded-3xl bg-[#222] p-7 text-white">
              <h3 className="text-xl">Nos Quedamos</h3>
              <p className="mt-3 text-white/80">
                0% de comisión por reserva directa. Por una reserva de $400.000 no nos pagás
                ningún porcentaje: el abono es el mismo con una reserva o con cincuenta. Si
                usás Mercado Pago, se aplican sus costos de procesamiento.
              </p>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Qué diferencia hay entre Booking, Airbnb y un motor de reservas propio?
          </h2>
          <p className={body}>
            Booking y Airbnb hacen que te descubran personas que todavía no conocen tu
            alojamiento. Tu motor de reservas recibe directo a quienes llegan por tus redes,
            recomendaciones, Google o tus campañas. Los dos canales se complementan.
          </p>
          <Table
            head={["Característica", "Booking y Airbnb", "Nos Quedamos"]}
            rows={[
              [
                "Cómo llegan los huéspedes",
                "Buscan dentro de la plataforma",
                "Desde tus propios canales",
              ],
              ["Modelo de cobro", "Comisión por reserva", "Abono mensual fijo"],
              [
                "Identidad visual",
                "El formato de cada plataforma",
                "Tu marca, logo y colores",
              ],
              ["Dominio propio", "No", ".com.ar incluido en Pro"],
              [
                "Cobro de señas",
                "Según cada plataforma",
                "Transferencia, o Mercado Pago en Pro",
              ],
              [
                "Promociones",
                "Las herramientas de cada plataforma",
                "Tus cupones y promociones",
              ],
              [
                "Costo cuando crecen las reservas",
                "Crece con la facturación",
                "Se mantiene el abono",
              ],
            ]}
          />
        </section>

        <section className="bg-[#F7F7F7]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Cuántas reservas directas necesitás para cubrir el abono?
            </h2>
            <p className={body}>
              Depende del valor promedio de tus reservas y de la comisión que pagarías si esas
              estadías entraran por una plataforma. Con una comisión de referencia del 15%:
            </p>
            <Table
              head={[
                "Valor promedio de la reserva",
                "Comisión evitada",
                "Reservas para cubrir Base",
                "Reservas para cubrir Pro",
              ]}
              rows={[150000, 250000, 350000, 500000, 600000].map((v) => [
                ars(v),
                ars(v * 0.15),
                String(Math.ceil(plans.base.price / (v * 0.15))),
                String(Math.ceil(plans.pro.price / (v * 0.15))),
              ])}
            />
            <p className={body}>
              Si una estadía en tu alojamiento cuesta $350.000, una sola reserva directa ya
              cubre el plan Base, y con dos cubrís el Pro.
            </p>
            <p className={note}>
              Con precios regulares de Nos Quedamos y solo la comisión evitada. Descuentos,
              publicidad y costos de cobro pueden cambiar el resultado.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cuánto podrías ahorrar en una temporada?
          </h2>
          <p className={body}>
            Supongamos que en diciembre, enero y febrero una parte de tus reservas llega por
            tus propios canales, con un valor promedio de $400.000 y una comisión de referencia
            del 15%.
          </p>
          <Table
            head={[
              "Reservas directas por mes",
              "Comisiones evitadas en 3 meses",
              "Ahorro descontando el plan Pro",
            ]}
            strong={2}
            rows={[3, 5, 10, 15, 20].map((n) => [
              String(n),
              ars(n * 3 * 60000),
              ars(n * 3 * 60000 - plans.pro.price * 3),
            ])}
          />
          <p className={body}>
            Con cinco reservas directas por mes durante el verano, la diferencia llega a{" "}
            <strong className="text-[#222]">$663.000 a tu favor</strong> después de pagar el
            abono Pro: plata para renovar equipamiento, mejorar las instalaciones o invertir en
            publicidad.
          </p>
          <p className={note}>
            Ejemplo hipotético. Supone reservas que de otro modo habrían pagado comisión. No
            incluye impuestos, descuentos, procesamiento de pagos ni costo de conseguir
            huéspedes.
          </p>
          <div className="mt-8">
            <Cta link={link} />
          </div>
        </section>

        <section id="canales" className="scroll-mt-20 bg-[#222] text-white">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Cómo conseguir más reservas directas sin dejar Booking ni Airbnb?
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/80">
              Podés seguir en las dos plataformas y armar tu canal directo de a poco. Un buen
              comienzo es ofrecerle un camino simple para reservar a todas las consultas que ya
              te llegan por fuera de ellas.
            </p>
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl bg-white/10 p-7">
                <h3 className="text-xl">Respetá las reservas de cada plataforma</h3>
                <p className="mt-3 text-white/80">
                  Si alguien te consulta por Airbnb o Booking, gestioná esa reserva dentro de
                  la plataforma y respetá sus reglas de comunicación, reserva y pago. Evitá:
                </p>
                <ul className="mt-4 space-y-2 text-white/90">
                  {[
                    "Pedirle al huésped que cancele para reservar directo.",
                    "Ofrecer un descuento para sacar la reserva de la plataforma.",
                    "Pasar enlaces o contactos para esquivar la comisión.",
                    "Usar los datos de una reserva para mandar publicidad sin permiso.",
                  ].map((t) => (
                    <li key={t} className="flex gap-2">
                      <X size={18} className="mt-1 shrink-0 text-[#F28B82]" /> {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-white/60">
                  Airbnb también restringe promocionar estadías futuras por fuera de su
                  plataforma. En Booking, revisá las condiciones de tu contrato.
                </p>
              </div>
              <div className="rounded-3xl bg-white/10 p-7">
                <h3 className="text-xl">Desarrollá tus propios canales</h3>
                <p className="mt-3 text-white/80">
                  Empezá por quienes llegan por su cuenta a través de:
                </p>
                <ul className="mt-4 space-y-2 text-white/90">
                  {[
                    "Tu perfil de Instagram",
                    "Tu WhatsApp comercial",
                    "Tu ficha de Google Maps",
                    "Tu sitio web",
                    "Recomendaciones de otros huéspedes",
                    "Tus propias campañas de publicidad",
                    "Tus contactos, obtenidos con su consentimiento",
                  ].map((t) => (
                    <li key={t} className="flex gap-2">
                      <Check size={18} className="mt-1 shrink-0 text-[#22D3EE]" /> {t}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-white/80">
                  A cada uno le ofrecés tu motor de reservas para que vea disponibilidad y
                  reserve en el momento. Y trabajá una marca fácil de recordar, con perfiles al
                  día y dominio propio, para que te encuentren cuando quieran volver.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-3">
          <div>
            <h2 className="text-2xl leading-tight" style={display}>
              Reservas directas desde Instagram
            </h2>
            <p className="mt-3 text-[#484848]">
              Mucha gente elige sus vacaciones mirando fotos y videos. El problema es cuando
              encuentra un lugar que le gusta y tiene que esperar una respuesta para saber el
              precio. Poné el enlace a tu motor de reservas en la biografía:
            </p>
            <Quote>
              {
                "🌿 Cabañas en las Sierras de Córdoba\n🏡 Unidades para 2 a 6 personas\n📅 Consultá disponibilidad y precios\n👇 Reservá directo con nosotros"
              }
            </Quote>
            <p className="mt-4 text-[#484848]">
              Sumá el enlace en las historias («Mirá qué cabañas están libres», «Consultá
              disponibilidad para el finde largo») y una historia destacada que muestre cómo
              reservar y pagar la seña.
            </p>
          </div>
          <div>
            <h2 className="text-2xl leading-tight" style={display}>
              Reservas directas desde WhatsApp
            </h2>
            <p className="mt-3 text-[#484848]">
              WhatsApp puede seguir siendo tu canal de atención principal. La diferencia es que
              ya no calculás cada presupuesto ni mandás las mismas fotos una y otra vez. Guardá
              una respuesta rápida:
            </p>
            <Quote>
              {
                "¡Hola! 😊 Gracias por escribirnos.\nEn este enlace ves las fechas libres, las fotos de cada unidad y el precio final de tu estadía. También podés reservar y pagar la seña.\n👉 [enlace a tu motor de reservas]\nSi tenés alguna duda, escribime y te ayudo."
              }
            </Quote>
            <p className="mt-4 text-[#484848]">
              Ponelo también en tu perfil de WhatsApp Business, en el mensaje de bienvenida y
              en tus estados.
            </p>
          </div>
          <div>
            <h2 className="text-2xl leading-tight" style={display}>
              Reservas directas desde Google Maps
            </h2>
            <p className="mt-3 text-[#484848]">
              Cuando alguien busca alojamiento en una localidad, muchas veces empieza por
              Google Maps. Si tu alojamiento cumple los requisitos del Perfil de Empresa de
              Google:
            </p>
            <ol className="mt-4 space-y-2 text-[#484848]">
              {[
                "Tené al día el nombre, la ubicación, el teléfono, las fotos y los servicios.",
                "Poné el enlace a tu motor de reservas en el campo de sitio web.",
                "Subí fotos recientes y respondé las reseñas. Pedí opiniones honestas, sin ofrecer nada a cambio.",
                "Asegurate de que se pueda reservar desde el celular: el motor de Nos Quedamos está pensado para eso.",
              ].map((t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="font-bold text-[#0095B3]">{i + 1}.</span> {t}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-[#F7F7F7]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              Que tus huéspedes vuelvan, con cupones de descuento
            </h2>
            <p className={body}>
              Un huésped que ya te conoce y la pasó bien puede volver a elegirte. Con Nos
              Quedamos creás cupones para incentivar nuevas reservas directas entre tus
              clientes y contactos propios. Por ejemplo, una estadía de $400.000 con un 10% de
              descuento para quien vuelve:
            </p>
            <Table
              head={[
                "Concepto",
                "Reserva con 15% de comisión",
                "Reserva directa con cupón 10%",
              ]}
              strong={2}
              rows={[
                ["Precio original", "$400.000", "$400.000"],
                ["Descuento al huésped", "$0", "$40.000"],
                ["Comisión", "$60.000", "$0"],
                ["Total que paga el huésped", "$400.000", "$360.000"],
                ["Lo que recibís vos", "$340.000", "$360.000"],
              ]}
            />
            <p className="mt-5 text-lg font-semibold">
              El huésped ahorra $40.000 y vos recibís $20.000 más por esa estadía.
            </p>
            <p className={note}>
              Ejemplo ilustrativo sin cargos extra al huésped, abono, costos de cobro ni
              impuestos.
            </p>
            <Table
              head={["Cupón", "Beneficio sugerido", "Objetivo"]}
              rows={[
                ["VOLVE10", "10% de descuento", "Que vuelvan a reservar"],
                ["ESCAPADA5", "5% de descuento", "Promover escapadas cortas"],
                [
                  "TEMPORADABAJA",
                  "10% de descuento",
                  "Mejorar la ocupación fuera de temporada",
                ],
                ["AMIGOS10", "10% de descuento", "Incentivar recomendaciones"],
                ["VACACIONES", "5% de descuento", "Promover reservas anticipadas"],
              ]}
            />
            <Quote>
              {
                "¡Hola! 😊 Nos encantó recibirte y queremos invitarte a volver.\nEn tu próxima estadía tenés un 10% de descuento con el código VOLVE10.\n👉 [enlace a tu motor de reservas]\n¡Te esperamos!"
              }
            </Quote>
            <p className={note}>
              Mandá promociones solo a contactos propios que aceptaron recibirlas, con una
              forma simple de darse de baja, y respetando las reglas de las plataformas de
              origen.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cómo saber si tu estrategia de reservas directas funciona?
          </h2>
          <p className={body}>
            Medí qué porcentaje de tus reservas llega directo:{" "}
            <strong className="text-[#222]">reservas directas ÷ reservas totales × 100</strong>
            . Si en un mes recibís 20 reservas y 5 son directas, tu porcentaje es del 25%. Con
            20 reservas de $300.000 y 15% de comisión en las que pasan por plataformas:
          </p>
          <Table
            head={["Reservas directas", "Reservas por plataformas", "Comisiones por mes"]}
            rows={[0, 25, 50, 75, 100].map((pct) => {
              const inter = 20 - (20 * pct) / 100
              return [pct + "%", String(inter), ars(inter * 300000 * 0.15)]
            })}
          />
          <p className={body}>
            Pasar del 25% al 50% de reservas directas baja las comisiones en $225.000 por mes.
            Ponete un objetivo simple para los próximos meses y mirá cuánto te cuesta conseguir
            cada reserva y cuánto te queda después de todos los gastos.
          </p>
        </section>

        <section id="precios" className="scroll-mt-20 bg-[#F7F7F7]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Cuánto cuesta un motor de reservas sin comisiones?
            </h2>
            <p className={body}>Elegís un abono mensual fijo en pesos argentinos.</p>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <article className="rounded-3xl bg-white p-7 ring-1 ring-black/10">
                <h3 className="text-xl">Plan Base · {ars(plans.base.price)} por mes</h3>
                <p className="mt-2 text-[#484848]">
                  Para empezar a recibir reservas directas desde tus canales y cobrar señas por
                  transferencia.
                </p>
                <ul className="mt-4 space-y-2">
                  {[
                    "0% de comisión por reserva",
                    "Motor de reservas con tu marca",
                    "Calendario y gestión de reservas",
                    "Señas por transferencia",
                    "Tarifas, promociones y cupones",
                    "Informes y avisos automáticos por mail",
                  ].map((t) => (
                    <li key={t} className="flex gap-2">
                      <Check size={18} className="mt-0.5 shrink-0 text-[#0095B3]" /> {t}
                    </li>
                  ))}
                </ul>
              </article>
              <article className="rounded-3xl bg-[#222] p-7 text-white">
                <h3 className="text-xl">Plan Pro · {ars(plans.pro.price)} por mes</h3>
                <p className="mt-2 text-white/80">
                  Para combinar reservas directas con Booking y Airbnb y cobrar con tarjeta.
                  Todo lo de Base, más:
                </p>
                <ul className="mt-4 space-y-2">
                  {[
                    "Cobro con Mercado Pago",
                    "Sincronización con Airbnb y Booking por iCal",
                    "4 diseños a elección",
                    "Dominio .com.ar incluido",
                    "Reseñas de Google en tu página",
                  ].map((t) => (
                    <li key={t} className="flex gap-2">
                      <Check size={18} className="mt-0.5 shrink-0 text-[#22D3EE]" /> {t}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
            <p className="mt-6 text-[#484848]">
              En los dos planes hacemos la configuración inicial sin costo. Pagando el año, te
              regalamos dos meses.{" "}
              <strong className="text-[#222]">Programa Fundadores:</strong> los primeros 10
              alojamientos pagan {ars(plans.base.founder)} (Base) o {ars(plans.pro.founder)}{" "}
              (Pro) por mes, congelado por 12 meses, sujeto a cupos.
            </p>
            <div className="mt-8">
              <Cta link={link} />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Tenés un complejo de cabañas?
          </h2>
          <p className={body}>
            Si manejás varias unidades y querés ordenar disponibilidad, tarifas y reservas en
            un solo lugar, mirá cómo funciona nuestro{" "}
            <Link
              href="/motor-de-reservas-para-cabanas"
              className="font-semibold text-[#0095B3] underline underline-offset-4"
            >
              motor de reservas para cabañas
            </Link>
            . También podés recorrer el motor de reservas de{" "}
            <Link
              href="/alma-calma"
              className="font-semibold text-[#0095B3] underline underline-offset-4"
            >
              Alma Calma
            </Link>
            , bungalows en Agua de Oro, Sierras Chicas, Córdoba.
          </p>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre reservas directas sin comisiones
          </h2>
          <div className="mt-8 divide-y divide-black/10">
            {faqs.map(([q, a]) => (
              <div key={q} className="py-6">
                <h3 className="text-lg">{q}</h3>
                <p className="mt-2 leading-relaxed text-[#484848]">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#222] text-white">
          <div className="mx-auto max-w-4xl px-5 py-20 text-center">
            <h2 className="text-4xl leading-tight sm:text-5xl" style={display}>
              Más reservas directas. Menos plata en comisiones.
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Cada persona que te descubre en Instagram, te escribe por WhatsApp o te encuentra
              en Google es una reserva directa posible. Dale la opción de elegir fechas, ver el
              precio y reservar en el momento. Nosotros te dejamos el motor funcionando.
            </p>
            <div className="mt-8">
              <Cta link={link} light />
            </div>
            <p className="mt-4 text-sm text-white/60">
              0% de comisión por reserva · Abono fijo en pesos · Sin instalación ni permanencia
            </p>
            <p className="mt-10 text-xs text-white/40">Actualizado en diciembre de 2026.</p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
