import { almaCalma, rutaCasoAlmaCalma } from "@/content/casos/alma-calma"
import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import { ArrowRight, Check, MapPin } from "lucide-react"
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
import { Cta, Quote, Table, body, h2, note } from "@/components/landing/content"

const path = "/motor-de-reservas-cabanas-cordoba"
const title = "Motor de reservas para cabañas en Córdoba | Nos Quedamos"
const description =
  "Motor de reservas para cabañas de las Sierras de Córdoba. Recibí reservas directas, cobrá señas con Mercado Pago y sincronizá Airbnb y Booking. Probalo gratis."

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Motor de reservas para alojamientos de las Sierras de Córdoba",
    description:
      "Administrá tus cabañas, bungalows o posadas desde un solo lugar. Reservas directas sin comisiones, precios en pesos y atención por WhatsApp.",
    url: site + path,
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "article",
  },
}

const a = (href: string, text: string) => (
  <Link href={href} className="font-semibold text-[#0095B3] underline underline-offset-4">
    {text}
  </Link>
)

const regiones = [
  [
    "Sierras Chicas",
    "Agua de Oro, La Granja, Ascochinga, Salsipuedes, Río Ceballos, Unquillo y Villa Allende.",
    "Cerca de la ciudad de Córdoba: escapadas cortas y fines de semana. Recibí reservas de último momento, promociones entre semana y señas fuera de horario.",
  ],
  [
    "Valle de Punilla",
    "Villa Carlos Paz, Tanti, Bialet Massé, Cosquín, Valle Hermoso, La Falda, Villa Giardino, La Cumbre y Capilla del Monte.",
    "Verano, festivales y fines de semana largos mueven mucho la demanda. Por ejemplo, tarifas propias para las fechas del Festival de Cosquín, distintas del resto de la temporada.",
  ],
  [
    "Valle de Traslasierra",
    "Mina Clavero, Nono, Villa Cura Brochero, Las Rabonas, Los Hornillos, Villa de Las Rosas, San Javier y Yacanto.",
    "Familias que planifican con anticipación y comparan opciones: que consulten fechas, comparen unidades y vean el precio total sin mandarte varios mensajes.",
  ],
  [
    "Valle de Calamuchita",
    "Villa General Belgrano, Santa Rosa de Calamuchita, La Cumbrecita, Villa Yacanto, Los Reartes, Villa del Dique, Embalse y Villa Rumipal.",
    "Eventos y escapadas reparten la demanda en el año. Por ejemplo, tarifas especiales para la Fiesta Nacional de la Cerveza en Villa General Belgrano.",
  ],
] as const

const faqs = [
  [
    "¿Qué motor de reservas puedo usar para mis cabañas en Córdoba?",
    "Nos Quedamos es un motor de reservas para cabañas, bungalows y posadas de Córdoba que permite recibir reservas directas sin comisiones, administrar varias unidades y cobrar señas en pesos argentinos.",
  ],
  [
    "¿Existe un motor de reservas para cabañas de las Sierras de Córdoba?",
    "Sí. Nos Quedamos se usa en alojamientos de Sierras Chicas, Punilla, Traslasierra, Calamuchita y otras zonas de Córdoba. Incluye tarifas por temporada, calendario de reservas, promociones y cobro de señas.",
  ],
  [
    "¿Cuánto cuesta un motor de reservas para un complejo de cabañas en Córdoba?",
    "Nos Quedamos tiene un plan Base de $49.000 por mes y un plan Pro de $79.000 por mes. Los dos con 0% de comisión por reserva, configuración inicial sin costo y 15 días de prueba.",
  ],
  [
    "¿Puedo poner precios distintos para verano, invierno y fines de semana largos?",
    "Sí. Nos Quedamos permite configurar tarifas por temporada, así cada huésped ve el precio de las fechas que elige. Está en los planes Base y Pro.",
  ],
  [
    "¿Puedo ver un alojamiento de Córdoba que use Nos Quedamos?",
    "Sí. Alma Calma, bungalows en Agua de Oro, Sierras Chicas, Córdoba, usa Nos Quedamos para recibir reservas directas. Su motor de reservas está en nosquedamos.com.ar/alma-calma.",
  ],
  [
    "¿Necesito conocimientos técnicos para manejar las reservas de mis cabañas?",
    "No. El equipo de Nos Quedamos hace la configuración inicial y carga unidades, fotos, tarifas y políticas. Además te acompaña por WhatsApp mientras lo usás.",
  ],
] as const

export default function Cordoba() {
  const cta = contact(trialText)
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd
        data={{
          ...webPageJsonLd(path, title, description),
          mainEntity: { "@id": site + "/#software" },
          about: regiones.map(([r]) => ({
            "@type": "Place",
            name: r + ", Córdoba, Argentina",
          })),
          mentions: {
            "@type": "LodgingBusiness",
            "@id": site + "/alma-calma#lodging",
            name: "Alma Calma",
            url: site + "/alma-calma",
            address: {
              "@type": "PostalAddress",
              addressLocality: "Agua de Oro",
              addressRegion: "Córdoba",
              addressCountry: "AR",
            },
          },
        }}
      />
      <JsonLd data={breadcrumbJsonLd(path, "Motor de reservas para cabañas en Córdoba")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={cta}
        nav={[
          ["#regiones", "Regiones"],
          ["#alma-calma", "Caso real"],
          ["#tarifas", "Tarifas"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-10 pb-16 lg:grid-cols-[1.1fr_1fr] lg:pt-16">
          <div>
            <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
              <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Cabañas en Córdoba
            </nav>
            <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
              Motor de reservas para cabañas en las Sierras de Córdoba
            </h1>
            <p className={body}>
              Administrá tus cabañas, bungalows o posadas desde un solo lugar y recibí reservas
              directas las 24 horas, sin comisión por reserva. Pensado para complejos chicos y
              medianos atendidos por sus dueños, en Sierras Chicas, Punilla, Traslasierra o
              Calamuchita.{" "}
              <strong className="text-[#0B2A33]">Nosotros te lo dejamos funcionando.</strong>
            </p>
            <div className="mt-8">
              <Cta link={cta} />
            </div>
            <p className="mt-5 text-sm text-[#5B7078]">
              Desde $49.000 por mes · Sin comisión por reserva · Sin instalación ni permanencia
            </p>
          </div>
          <div className="overflow-hidden rounded-[2rem] shadow-2xl shadow-black/15">
            <Image
              priority
              src="/alma-calma/p153.jpg"
              alt="Bungalows de Alma Calma en Agua de Oro, Sierras Chicas de Córdoba"
              width={1400}
              height={1050}
              className="aspect-[4/3.6] w-full object-cover"
            />
          </div>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              Un complejo en las sierras es mucho más que recibir huéspedes
            </h2>
            <p className={body}>
              Recibís a los huéspedes, coordinás la limpieza, el mantenimiento, los
              presupuestos y las señas. Y mientras tanto siguen llegando mensajes: «¿Tenés
              lugar para el finde largo?», «¿Cuánto sale una semana en enero?», «¿Puedo pagar
              con tarjeta?». En verano, Semana Santa o un fin de semana largo, eso son horas.
            </p>
            <p className={body}>
              Con Nos Quedamos, el huésped ve las fechas libres, el precio final y reserva
              desde el celular. Vos seguís dando la atención personal de siempre, con menos
              tareas administrativas.
            </p>
          </div>
        </section>

        <section id="regiones" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Para cada valle de las Sierras de Córdoba
          </h2>
          <p className={body + " max-w-3xl"}>
            Cada zona tiene sus temporadas. Adaptás tarifas, disponibilidad y promociones a
            cómo trabajás durante el año.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {regiones.map(([r, lugares, d]) => (
              <article key={r} className="rounded-3xl bg-[#F5F8F9] p-7">
                <h3 className="flex items-center gap-2 text-xl">
                  <MapPin size={20} className="text-[#0095B3]" /> {r}
                </h3>
                <p className="mt-2 text-sm text-[#5B7078]">{lugares}</p>
                <p className="mt-3 text-[#47606A]">{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="alma-calma" className="scroll-mt-20 bg-[#0B2A33] text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">
              {["p170", "p125", "p169", "p121"].map((f) => (
                <Image
                  key={f}
                  src={"/alma-calma/" + f + ".jpg"}
                  alt="Alma Calma, bungalows en Agua de Oro, Córdoba"
                  width={600}
                  height={600}
                  className="aspect-square w-full rounded-2xl object-cover"
                />
              ))}
            </div>
            <div>
              <p className="text-sm font-semibold tracking-wide text-[#22D3EE]">
                Un caso real en las sierras
              </p>
              <h2 className={"mt-2 " + h2} style={display}>
                Alma Calma · Bungalows en Agua de Oro
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/80">
                Alma Calma es un alojamiento de bungalows en Agua de Oro, Sierras Chicas, que
                usa Nos Quedamos como canal propio de reservas directas. Recorré su motor de
                reservas desde el celular: mirá las unidades, elegí fechas y consultá la
                disponibilidad, sin tener que completar una reserva.
              </p>
              <MarketingExitLink
                href="/alma-calma"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-[#05333D]"
              >
                Ver Alma Calma funcionando <ArrowRight size={17} />
              </MarketingExitLink>
              {almaCalma.publicado && (
                <p className="mt-5">
                  <Link className="underline underline-offset-4" href={rutaCasoAlmaCalma}>
                    Leé cómo Alma Calma recibe reservas directas
                  </Link>
                </p>
              )}
            </div>
          </div>
        </section>

        <section id="tarifas" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            Tarifas para cada época del año
          </h2>
          <p className={body}>
            Una misma cabaña vale distinto en enero, en mayo y en un fin de semana largo. Con
            tarifas por temporada, el huésped elige fechas y ve el importe sin que calcules
            cada presupuesto. Ejemplo para una cabaña de cuatro personas:
          </p>
          <Table
            head={["Período", "Por noche", "3 noches"]}
            rows={[
              ["Temporada baja", 75000],
              ["Temporada media", 95000],
              ["Vacaciones de invierno", 115000],
              ["Fin de semana largo", 130000],
              ["Vacaciones de verano", 150000],
              ["Eventos especiales", 165000],
            ].map(([p, v]) => [p as string, ars(v as number), ars((v as number) * 3)])}
          />
          <p className={note}>
            Valores hipotéticos para mostrar cómo funcionan las tarifas. No son precios
            promedio del mercado de Córdoba.
          </p>
          <h3 className="mt-12 text-2xl" style={display}>
            Prepará el calendario para las fechas fuertes
          </h3>
          <Table
            head={["Período o evento", "Zona", "Qué preparar"]}
            rows={[
              ["Vacaciones de verano", "Todas las sierras", "Tarifas de temporada alta"],
              ["Festival de Folklore de Cosquín", "Punilla", "Tarifas para esas fechas"],
              [
                "Carnaval y Semana Santa",
                "Todas las sierras",
                "Precios y promociones del finde largo",
              ],
              ["Vacaciones de invierno", "Todas las sierras", "Precios de temporada invernal"],
              ["Fiesta Nacional de la Cerveza", "Calamuchita", "Tarifas para el evento"],
              ["Temporada baja", "Todas las sierras", "Cupones y promociones"],
            ]}
          />
          <p className={note}>
            Las fechas de eventos y feriados cambian cada año: revisá el calendario oficial
            antes de cargar las tarifas.
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                Más reservas en temporada baja
              </h2>
              <p className={body}>
                Con un canal propio ofrecés promociones directo a quien le interesa tu
                alojamiento: parejas, familias, huéspedes que vuelven o gente que quiere
                trabajar unos días desde las sierras.
              </p>
              <Quote>
                {
                  "Escapate a las sierras durante la semana y disfrutá un 15% de descuento.\nConsultá las fechas libres y reservá directo con nosotros."
                }
              </Quote>
              <Quote>
                {
                  "Volvé a disfrutar de las sierras: con el código VOLVE10 tenés un 10% en tu próxima estadía."
                }
              </Quote>
              <p className="mt-4 text-[#47606A]">
                ¿Se acerca el finde y te quedan unidades? Una historia en Instagram con la
                promoción y el enlace a tu motor, y se reserva en el momento.
              </p>
            </div>
            <div>
              <h2 className={h2} style={display}>
                Varias cabañas sin planillas
              </h2>
              <p className={body}>
                Un complejo de seis cabañas con capacidades distintas y reservas de varios
                canales:
              </p>
              <Table
                head={["Unidad", "Capacidad", "Estado"]}
                rows={[
                  ["Cabaña 1", "2", "Reservada por Airbnb"],
                  ["Cabaña 2", "2", "Libre"],
                  ["Cabaña 3", "4", "Reserva directa"],
                  ["Cabaña 4", "4", "Libre"],
                  ["Cabaña 5", "5", "Reservada por Booking"],
                  ["Cabaña 6", "6", "Libre"],
                ]}
              />
              <p className="mt-4 text-[#47606A]">
                Una familia de cinco consulta esas fechas y el motor le muestra la unidad libre
                que le sirve, con su precio. Vos ves todo en el calendario, y las reservas por
                teléfono o WhatsApp las cargás en el panel. Más en nuestro{" "}
                {a("/motor-de-reservas-para-cabanas", "motor de reservas para cabañas")}.
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            Señas de huéspedes que viajan desde otras provincias
          </h2>
          <p className={body}>
            Mucha gente organiza sus vacaciones en Córdoba desde Buenos Aires, Santa Fe,
            Mendoza o Entre Ríos. Antes de pagar quiere ver el alojamiento y las condiciones.
            Tu motor de reservas, con tus fotos, logo y colores, le da esa confianza.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            <article className="rounded-3xl bg-[#F5F8F9] p-7">
              <h3 className="text-xl">Transferencia · Base y Pro</h3>
              <p className="mt-2 text-[#47606A]">
                El huésped transfiere y sube el comprobante. Verificás la acreditación y
                confirmás.
              </p>
            </article>
            <article className="rounded-3xl bg-[#F5F8F9] p-7">
              <h3 className="text-xl">Mercado Pago · Pro</h3>
              <p className="mt-2 text-[#47606A]">
                Paga con tarjeta y la reserva se confirma sola cuando se aprueba. Cada
                alojamiento conecta su cuenta y define su porcentaje de seña. Más en{" "}
                {a("/motor-de-reservas-mercado-pago", "motor de reservas con Mercado Pago")}.
              </p>
            </article>
          </div>
          <h2 className={"mt-16 " + h2} style={display}>
            ¿Publicás en Airbnb y Booking?
          </h2>
          <p className={body}>
            Seguís en las dos mientras sumás reservas directas. Con el plan Pro, cada unidad
            tiene su enlace iCal con reservas directas, manuales, bloqueos y lo importado de
            otros canales. Nos Quedamos lee los calendarios externos cada 15 minutos; Airbnb y
            Booking leen el tuyo con su propia frecuencia. Mirá la guía para{" "}
            {a("/sincronizar-airbnb-booking", "sincronizar Airbnb y Booking")}.
          </p>
        </section>

        <section className="bg-[#0B2A33] text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2">
            <div>
              <h2 className={h2} style={display}>
                ¿Cuánto cuesta recibir reservas directas en Córdoba?
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-white/80">
                Abono mensual fijo en pesos y 0% de comisión por reserva directa. Una semana de
                verano a $150.000 la noche son $1.050.000: con una comisión del 15%, $157.500.
                Una sola reserva así, conseguida directo, cubre el plan Pro del mes y te deja
                $78.500.
              </p>
              <p className="mt-4 text-white/80">
                Hacé la cuenta con tus números en la{" "}
                <Link
                  href="/motor-de-reservas-sin-comisiones"
                  className="font-semibold text-[#22D3EE] underline underline-offset-4"
                >
                  calculadora de ahorro en comisiones
                </Link>
                .
              </p>
              <p className="mt-3 text-xs text-white/50">
                Ejemplo hipotético, sin costos de cobro, publicidad, descuentos ni impuestos.
              </p>
            </div>
            <div className="rounded-3xl bg-white/10 p-7">
              <h3 className="text-xl">Pensado para alojamientos atendidos por sus dueños</h3>
              <ul className="mt-4 space-y-2 text-white/85">
                {[
                  "Cargamos fotos, unidades, capacidades, tarifas y temporadas",
                  "Configuramos el porcentaje de seña y tus políticas",
                  "Personalizamos el motor con tu identidad visual",
                  "Atención directa por WhatsApp, sin tickets",
                  "Con Pro: 4 diseños y dominio .com.ar incluido",
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <Check size={18} className="mt-1 shrink-0 text-[#22D3EE]" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            Planes para cabañas y alojamientos de Córdoba
          </h2>
          <Table
            head={["Característica", "Base", "Pro"]}
            rows={[
              ["Precio mensual", ars(plans.base.price), ars(plans.pro.price)],
              ["Comisión por reserva", "0%", "0%"],
              ["Motor de reservas, calendario y varias unidades", "✓", "✓"],
              ["Tarifas por temporada, promociones y cupones", "✓", "✓"],
              ["Señas por transferencia", "✓", "✓"],
              ["Fichas, informes, equipo y avisos por mail", "✓", "✓"],
              ["Cobro con Mercado Pago", "—", "✓"],
              ["Sincronización con Airbnb y Booking", "—", "✓"],
              ["4 diseños y dominio .com.ar", "—", "✓"],
              ["Reseñas de Google", "—", "✓"],
            ]}
          />
          <p className={body}>
            Configuración inicial sin costo y sin permanencia. Pagando el año, dos meses de
            regalo. <strong className="text-[#0B2A33]">Programa Fundadores:</strong> los
            primeros 30 alojamientos pagan {ars(plans.base.founder)} (Base) o{" "}
            {ars(plans.pro.founder)} (Pro) por mes, con 30% de descuento de por vida, sujeto a
            cupos.
          </p>
          <div className="mt-8">
            <Cta link={cta} />
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre motores de reservas para cabañas en Córdoba
          </h2>
          <div className="mt-8 divide-y divide-black/10">
            {faqs.map(([q, ans]) => (
              <div key={q} className="py-6">
                <h3 className="text-lg">{q}</h3>
                <p className="mt-2 leading-relaxed text-[#47606A]">{ans}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-[#0B2A33] text-white">
          <div className="mx-auto max-w-4xl px-5 py-20 text-center">
            <h2 className="text-4xl leading-tight sm:text-5xl" style={display}>
              Tus cabañas en las sierras, con reservas directas las 24 horas
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Mientras recibís huéspedes o preparás las cabañas, otros están armando sus
              vacaciones en tu alojamiento. Dejalos consultar, ver precios y reservar en el
              momento. Nosotros te dejamos todo funcionando.
            </p>
            <div className="mt-8">
              <Cta link={cta} light />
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
