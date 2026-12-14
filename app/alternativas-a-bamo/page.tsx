import type { Metadata } from "next"
import Link from "next/link"
import {
  JsonLd,
  SiteFooter,
  SiteHeader,
  MarketingExitLink,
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
import { ProviderCalculator } from "@/components/landing/provider-calculator"
import { Cta, Quote, Table, body, h2, note } from "@/components/landing/content"
const path = "/alternativas-a-bamo"
const title = "Alternativas a BAMO en Argentina | Nos Quedamos"
const description =
  "¿Buscás una alternativa a BAMO? Conocé Nos Quedamos, un motor de reservas con abono fijo, Mercado Pago y sincronización con Airbnb y Booking."
export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "¿Buscás una alternativa a BAMO para tu alojamiento?",
    description:
      "Conocé Nos Quedamos y compará precios, funcionalidades, medios de pago, sincronización de calendarios y atención personalizada.",
    url: site + path,
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "article",
  },
}
const { base, pro } = plans
const options = [base, pro]
const faqs = [
  [
    "¿Qué alternativa a BAMO existe en Argentina?",
    "Nos Quedamos es una alternativa para cabañas, bungalows, posadas y otros alojamientos turísticos de Argentina. Tiene un abono fijo en pesos y cobra 0% de comisión por reserva.",
  ],
  [
    "¿Cuánto cuesta Nos Quedamos?",
    `El plan Base cuesta ${ars(base.price)} por mes y el Pro, ${ars(pro.price)}. Incluyen configuración inicial gratuita, sin permanencia mínima y con 15 días de prueba del plan Pro.`,
  ],
  [
    "¿Qué alternativa a BAMO permite cobrar señas con Mercado Pago?",
    "Nos Quedamos permite conectar la cuenta de Mercado Pago de cada alojamiento en el plan Pro. Cuando se aprueba la seña, la reserva se confirma automáticamente.",
  ],
  [
    "¿Qué alternativa a BAMO permite sincronizar Airbnb y Booking?",
    "Nos Quedamos Pro sincroniza fechas ocupadas mediante iCal. Consulta los calendarios externos cada 15 minutos y ofrece un enlace de exportación independiente para cada unidad.",
  ],
  [
    "¿Puedo cambiar de BAMO a Nos Quedamos?",
    "Sí. Antes de hacer el cambio, revisá tus reservas futuras, los pagos pendientes, las condiciones de contratación y los calendarios externos.",
  ],
  [
    "¿Cómo puedo probar Nos Quedamos antes de contratar?",
    "Podés probar el plan Pro gratis durante 15 días. Nuestro equipo configura tu alojamiento sin costo y te acompaña por WhatsApp.",
  ],
] as const
const section = "mx-auto max-w-4xl scroll-mt-20 px-5 py-14"
const anchor = "font-semibold text-[#0095B3] underline underline-offset-4"
const sub = "mt-8 text-xl font-semibold"
const migration = [
  [
    "Revisá tus reservas futuras",
    "Anotá las fechas, la unidad, las señas recibidas y el saldo pendiente de cada estadía confirmada.",
  ],
  [
    "Guardá la información del alojamiento",
    "Reuní fotos, descripciones, tarifas y políticas. Guardá de forma segura solo los datos de huéspedes que estés autorizado a tratar.",
  ],
  [
    "Revisá las condiciones de tu proveedor actual",
    "Verificá los plazos de baja, la permanencia, los servicios contratados y quién administra tu dominio.",
  ],
  [
    "Configurá el nuevo motor de reservas",
    "En Nos Quedamos cargamos la información inicial y te acompañamos en la puesta en marcha. Registrá las ocupaciones existentes antes de abrir nuevas fechas a la venta.",
  ],
  [
    "Reconectá los calendarios externos",
    "Reemplazá los enlaces de Airbnb y Booking de manera controlada. Verificá la disponibilidad de cada unidad en todos los canales.",
  ],
  [
    "Actualizá tus enlaces comerciales",
    "Probá el recorrido desde el celular y actualizá Instagram, WhatsApp Business, Facebook, Google Maps, tu sitio y tus campañas publicitarias.",
  ],
]
export default function AlternativasABamo() {
  const link = contact(trialText)
  return (
    <div className="overflow-x-clip bg-white text-[#222]" style={landingTheme}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Alternativas a BAMO")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={link}
        nav={[
          ["#comparar", "Qué comparar"],
          ["#precios", "Precios"],
          ["#calculadora", "Calculadora"],
          ["#migrar", "Cómo cambiar"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <main>
        <section className="mx-auto max-w-4xl px-5 pt-10 pb-16 lg:pt-16">
          <nav aria-label="Ruta" className="text-sm text-[#717171]">
            <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Alternativas a BAMO
          </nav>
          <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
            ¿Buscás alternativas a BAMO para tu alojamiento?
          </h1>
          <p className={body}>
            Si estás evaluando BAMO y querés conocer otras opciones para administrar las
            reservas de tus cabañas, bungalows o posadas en Argentina, te presentamos Nos
            Quedamos.
          </p>
          <p className={body}>
            Recibí reservas directas las 24 horas con tu propia marca, un abono mensual fijo en
            pesos y atención personalizada por WhatsApp. Con Pro también podés cobrar señas con
            Mercado Pago y sincronizar Airbnb y Booking.
          </p>
          <p className="mt-4 text-lg font-semibold">
            Nosotros nos ocupamos de dejarlo funcionando.
          </p>
          <div className="mt-8">
            <Cta link={link} />
          </div>
          <p className={note}>
            Desde {ars(base.price)} por mes · Sin comisión por reserva · Sin costo de
            instalación · Sin permanencia
          </p>
        </section>
        <section className="bg-[#F7F7F7]">
          <div className={section}>
            <h2 className={h2} style={display}>
              ¿Qué alternativa a BAMO existe en Argentina?
            </h2>
            <p className={body}>
              Nos Quedamos es un motor de reservas pensado especialmente para complejos de 2 a
              15 unidades atendidos por sus dueños. Podés administrar la disponibilidad y
              automatizar parte del trabajo diario.
            </p>
            <Table
              head={["Característica", "Nos Quedamos"]}
              rows={[
                ["Abono mensual", `Base ${ars(base.price)} · Pro ${ars(pro.price)}`],
                ["Comisión por reserva", "0%"],
                [
                  "Reservas directas",
                  "Disponibilidad y precio final online, calendario y reservas manuales",
                ],
                [
                  "Señas",
                  "Porcentaje configurable y transferencia con comprobante en ambos planes",
                ],
                [
                  "Mercado Pago",
                  "Cuenta propia y confirmación automática al aprobarse el pago en Pro",
                ],
                ["Disponibilidad", "Apartado temporal de fechas durante el pago"],
                ["Gestión", "Varias unidades, tarifas por temporada, promociones y cupones"],
                [
                  "Administración",
                  "Fichas de huéspedes, informes, equipo con permisos y correos automáticos",
                ],
                [
                  "Airbnb y Booking",
                  "iCal por unidad en Pro, importación cada 15 minutos y errores visibles en el panel",
                ],
                [
                  "Marca",
                  "Logo y colores propios. Pro incluye cuatro diseños y dominio .com.ar configurado",
                ],
                [
                  "Puesta en marcha",
                  "Carga inicial sin costo de fotos, unidades, tarifas y políticas",
                ],
                ["Atención", "WhatsApp directo con el equipo de desarrollo"],
                ["Condiciones", "15 días de prueba del plan Pro y sin permanencia mínima"],
              ]}
            />
            <p className={note}>
              Estamos preparando una comparación documentada con fuentes públicas.
            </p>
          </div>
        </section>
        <section id="comparar" className={section}>
          <h2 className={h2} style={display}>
            ¿Qué deberías comparar antes de contratar un motor de reservas?
          </h2>
          <p className={body}>
            Usá estos siete puntos para pedir presupuestos comparables y probar las tareas que
            hacés todos los días.
          </p>
          <h3 className={sub}>1. Cuánto vas a pagar por mes</h3>
          <p className={body}>
            Preguntá si el precio cambia con la cantidad de unidades, las reservas o la
            facturación. Revisá si hay cargos por instalación, integraciones, dominio o
            funciones adicionales. Nos Quedamos cobra un abono fijo. Los costos de
            procesamiento de Mercado Pago se calculan aparte.
          </p>
          <h3 className={sub}>2. Cómo vas a cobrar las señas</h3>
          <p className={body}>
            En ambos planes, el huésped puede transferir y subir el comprobante. Vos verificás
            la acreditación. Con el{" "}
            <Link className={anchor} href="/motor-de-reservas-mercado-pago">
              motor de reservas con Mercado Pago
            </Link>{" "}
            del plan Pro, conectás tu cuenta y elegís el porcentaje de seña. Las fechas quedan
            apartadas unos minutos mientras el huésped paga. Si se aprueba el pago, la reserva
            se confirma sola. Si no se aprueba, las fechas se liberan.
          </p>
          <h3 className={sub}>3. Cómo se sincronizan Airbnb y Booking</h3>
          <p className={body}>
            Averiguá qué información se comparte y cada cuánto se actualiza. Nos Quedamos Pro
            consulta los calendarios cada 15 minutos mediante iCal. Cada plataforma lee el
            enlace de tu unidad a su propio ritmo, así que puede haber demoras. Mirá cómo{" "}
            <Link className={anchor} href="/sincronizar-airbnb-booking">
              sincronizar Airbnb y Booking
            </Link>
            .
          </p>
          <h3 className={sub}>4. Cómo se presenta tu alojamiento</h3>
          <p className={body}>
            Probá desde el celular. Revisá las fotos, elegí fechas y fijate cuántos pasos lleva
            conocer el precio final y reservar. Con Pro podés elegir entre cuatro diseños, usar
            tu logo y colores y tener un dominio .com.ar incluido.
          </p>
          <h3 className={sub}>5. Quién hace la configuración inicial</h3>
          <p className={body}>
            Consultá quién carga las fotos, las capacidades de cada unidad, las tarifas y las
            políticas. En Nos Quedamos nos compartís la información y nuestro equipo prepara tu
            motor de reservas sin costo adicional.
          </p>
          <h3 className={sub}>6. Qué atención vas a recibir</h3>
          <p className={body}>
            Preguntá por los canales de soporte, los horarios y quién responde. En Nos Quedamos
            hablás directamente por WhatsApp con el equipo que desarrolla el producto.
          </p>
          <h3 className={sub}>7. Qué podés probar antes de contratar</h3>
          <p className={body}>
            Probá con tus propias unidades y tarifas. Durante los 15 días gratis de Nos
            Quedamos tenés acceso a todas las funciones del plan Pro.
          </p>
          <div className="mt-8">
            <Cta link={link} />
          </div>
        </section>
        <section id="precios" className={section}>
          <h2 className={h2} style={display}>
            ¿Cuánto cuesta Nos Quedamos?
          </h2>
          <p className={body}>
            Los dos planes incluyen configuración inicial sin costo, atención personalizada y
            0% de comisión por reserva. Con el pago anual te regalamos dos meses.
          </p>
          <Table
            head={["Costo en pesos argentinos", base.name, pro.name]}
            rows={[
              ["Abono mensual", ...options.map((p) => ars(p.price))],
              ["12 meses pagando mes a mes", ...options.map((p) => ars(p.price * 12))],
              ["Pago anual", ...options.map((p) => ars(p.price * 10))],
              ["Ahorro con pago anual", ...options.map((p) => ars(p.price * 2))],
            ]}
          />
          <p className={note}>
            Estimación con los abonos regulares actuales, suponiendo que se mantienen durante
            doce meses.
          </p>
          <h3 className={sub}>¿Qué costo representa por cada reserva?</h3>
          <p className={body}>
            Dividí el abono mensual por la cantidad de reservas del mes para conocer el costo
            promedio de la herramienta por operación.
          </p>
          <Table
            head={["Reservas por mes", ...options.map((p) => p.name + " por reserva")]}
            rows={[2, 5, 10, 15, 20, 30, 50].map((n) => [
              String(n),
              ...options.map((p) => ars(Math.round(p.price / n))),
            ])}
          />
          <p className={note}>
            Valores redondeados al peso. Este promedio ya está incluido en el abono mensual.
          </p>
          <p className={body}>
            Para estimar cuánto podrías ahorrar al recibir más reservas directas, usá nuestra{" "}
            <Link className={anchor} href="/motor-de-reservas-sin-comisiones">
              calculadora de ahorro en comisiones
            </Link>
            .
          </p>
        </section>
        <section id="calculadora" className="scroll-mt-20 bg-[#F7F7F7]">
          <div className="mx-auto max-w-6xl px-5 py-16">
            <h2 className={h2} style={display}>
              ¿Cuánto te cuesta tu motor de reservas actual?
            </h2>
            <p className={body}>
              Ingresá el abono, la comisión y los cargos de tu proveedor. Usá el mismo mes de
              referencia para las reservas y su valor promedio.
            </p>
            <div className="mt-8">
              <ProviderCalculator />
            </div>
          </div>
        </section>
        <section className={section}>
          <h2 className={h2} style={display}>
            ¿Para qué tipo de alojamiento es recomendable Nos Quedamos?
          </h2>
          <p className={body}>
            Si tenés un complejo, el{" "}
            <Link className={anchor} href="/motor-de-reservas-para-cabanas">
              motor de reservas para cabañas
            </Link>{" "}
            te permite consultar la ocupación de cada unidad y manejar tarifas por temporada.
            Para bungalows y posadas familiares, podés organizar las fichas de huéspedes y las
            señas en el mismo panel.
          </p>
          <p className={body}>
            Si recibís consultas por WhatsApp, compartí un enlace con disponibilidad y precios.
            Si además trabajás con Airbnb y Booking, podés vincular tus calendarios con Pro. Y
            si recién empezás, te ayudamos con la configuración sin que tengas que desarrollar
            un sitio web.
          </p>
          <h3 className={sub}>¿Cuándo conviene evaluar otras herramientas?</h3>
          <p className={body}>
            Si necesitás actualizar tarifas por API, manejar inventarios por categoría de
            habitación, recibir datos personales de huéspedes de otros canales o sincronizar en
            tiempo real, evaluá una herramienta especializada. La integración iCal de Nos
            Quedamos comparte fechas ocupadas de manera periódica.
          </p>
        </section>
        <section className="bg-[#F7F7F7]">
          <div className={section}>
            <h2 className={h2} style={display}>
              Alma Calma · Agua de Oro, Córdoba
            </h2>
            <p className={body}>
              Alma Calma es un alojamiento de bungalows de Sierras Chicas que usa Nos Quedamos
              para recibir reservas directas. Recorré el{" "}
              <MarketingExitLink className={anchor} href="/alma-calma">
                motor de reservas de Alma Calma
              </MarketingExitLink>{" "}
              desde el celular, explorá las unidades y elegí fechas para consultar precios y
              disponibilidad sin completar la reserva.
            </p>
            <p className={body}>
              Conocé cómo trabajamos con{" "}
              <Link className={anchor} href="/motor-de-reservas-cabanas-cordoba">
                alojamientos de las Sierras de Córdoba
              </Link>
              .
            </p>
          </div>
        </section>
        <section id="migrar" className={section}>
          <h2 className={h2} style={display}>
            ¿Cómo cambiar de motor de reservas sin perder las reservas existentes?
          </h2>
          <p className={body}>
            Si hoy usás BAMO u otro proveedor, organizá la transición antes de dar de baja el
            servicio anterior.
          </p>
          <ol>
            {migration.map(([step, text], i) => (
              <li key={step}>
                <h3 className={sub}>
                  {i + 1}. {step}
                </h3>
                <p className={body}>{text}</p>
              </li>
            ))}
          </ol>
          <Quote>
            Antes de cancelar el servicio anterior, comprobá que cada reserva futura figure en
            la unidad correcta, con sus fechas, su seña y el saldo pendiente.
          </Quote>
          <div className="mt-8">
            <Cta link={link} />
          </div>
        </section>
        <section className="bg-[#F7F7F7]">
          <div className={section}>
            <h2 className={h2} style={display}>
              ¿Qué plan de Nos Quedamos te conviene?
            </h2>
            <h3 className={sub}>Plan Base · {ars(base.price)} por mes</h3>
            <p className={body}>
              Si cobrás por transferencia y organizás las consultas de WhatsApp, Base incluye
              motor de reservas personalizado, calendario, comprobantes, tarifas por temporada,
              promociones, cupones, fichas de huéspedes, informes, equipo con permisos y avisos
              automáticos por email.
            </p>
            <h3 className={sub}>Plan Pro · {ars(pro.price)} por mes</h3>
            <p className={body}>
              Si querés automatizar cobros y trabajar con varios canales, Pro suma Mercado Pago
              con confirmación automática, sincronización con Airbnb y Booking, cuatro diseños
              a elección, dominio .com.ar y reseñas de Google.
            </p>
            <h3 className={sub}>Programa Fundadores</h3>
            <p className={body}>
              Los primeros 10 alojamientos que se incorporen al programa pueden acceder a Base
              por {ars(base.founder)} o Pro por {ars(pro.founder)} mensuales, con el precio
              congelado por 12 meses. Sujeto a disponibilidad de cupos.
            </p>
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre alternativas a BAMO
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
              Probá Nos Quedamos con tu propio alojamiento.
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Durante 15 días podés probar todas las funciones del plan Pro con tus propias
              unidades, fotografías y tarifas. Conocé la experiencia que tendrán tus huéspedes.
              Nosotros nos ocupamos de dejarlo funcionando.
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
