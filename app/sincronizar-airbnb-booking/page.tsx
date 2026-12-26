import type { Metadata } from "next"
import Link from "next/link"
import { Check } from "lucide-react"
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

const path = "/sincronizar-airbnb-booking"
const title = "Cómo sincronizar Airbnb y Booking con iCal | Nos Quedamos"
const description =
  "Aprendé a sincronizar Airbnb, Booking y tu motor de reservas con iCal. Unificá la disponibilidad de tus alojamientos y reducí el riesgo de reservas dobles."

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Cómo sincronizar Airbnb y Booking y evitar reservas dobles",
    description:
      "Conectá los calendarios de Airbnb, Booking y tus reservas directas. Cómo funciona iCal, cada cuánto se actualiza y cuáles son sus límites.",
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

function Steps({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <article className="rounded-3xl bg-[#F5F8F9] p-7">
      <h3 className="text-xl">{title}</h3>
      <ol className="mt-4 space-y-3 text-[#47606A]">
        {steps.map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="font-bold text-[#0095B3]">{i + 1}.</span> {t}
          </li>
        ))}
      </ol>
    </article>
  )
}

const faqs = [
  [
    "¿Cómo puedo sincronizar Airbnb y Booking?",
    "Con enlaces iCal, si tus publicaciones tienen habilitada esa función. También podés conectar las dos plataformas con Nos Quedamos para sumar tus reservas directas a la misma disponibilidad.",
  ],
  [
    "¿Cada cuánto se actualizan los calendarios de Airbnb y Booking?",
    "Nos Quedamos consulta los calendarios de Airbnb y Booking cada 15 minutos. Airbnb y Booking consultan el calendario de Nos Quedamos con su propia frecuencia, que puede ser distinta.",
  ],
  [
    "¿La sincronización con iCal evita todas las reservas dobles?",
    "No. iCal reduce el riesgo al compartir las fechas ocupadas entre calendarios, pero como se actualiza de forma periódica, queda un intervalo en el que podrían entrar dos reservas a la vez.",
  ],
  [
    "¿Se sincronizan los precios de Airbnb y Booking mediante iCal?",
    "No. La integración iCal de Nos Quedamos sincroniza fechas ocupadas. Precios, promociones, datos de huéspedes y condiciones se manejan por separado en cada plataforma.",
  ],
  [
    "¿Puedo sincronizar Airbnb, Booking y mis reservas directas en un mismo calendario?",
    "Sí. El plan Pro de Nos Quedamos importa los calendarios de Airbnb y Booking y comparte la disponibilidad de cada unidad con un enlace iCal. Las reservas por otros canales las cargás en el panel.",
  ],
  [
    "¿Cuánto cuesta un motor de reservas con sincronización de Airbnb y Booking?",
    "El plan Pro de Nos Quedamos cuesta $79.000 por mes e incluye sincronización iCal con Airbnb y Booking, motor de reservas directas, cobro con Mercado Pago y dominio .com.ar. Se prueba gratis 15 días.",
  ],
] as const

export default function Sincronizar() {
  const cta = contact(trialText)
  return (
    <div className="nq-pagina overflow-x-clip bg-white" style={landingTheme}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Sincronizar Airbnb y Booking")} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={cta}
        nav={[
          ["#ical", "Qué es iCal"],
          ["#conectar", "Cómo conectar"],
          ["#limites", "Qué sincroniza"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <main>
        <section className="mx-auto max-w-4xl px-5 pt-10 pb-16 lg:pt-16">
          <nav aria-label="Ruta" className="text-sm text-[#5B7078]">
            <Link href="/">Nos Quedamos</Link> <span aria-hidden>›</span> Sincronizar Airbnb y
            Booking
          </nav>
          <h1 className="mt-5 text-[2.5rem] leading-[1.05] sm:text-6xl" style={display}>
            Cómo sincronizar Airbnb y Booking para evitar reservas dobles
          </h1>
          <p className={body}>
            Si publicás en Airbnb y Booking y además recibís reservas por WhatsApp, Instagram o
            tu motor de reservas, tener todos los calendarios al día es un trabajo diario. Con
            Nos Quedamos sincronizás la disponibilidad por iCal y ves las fechas ocupadas en un
            solo lugar.
          </p>
          <p className="mt-4 text-lg font-semibold">
            Menos trabajo manual y menos riesgo de aceptar dos reservas para la misma unidad.
          </p>
          <div className="mt-8">
            <Cta link={cta} />
          </div>
          <p className="mt-5 text-sm text-[#5B7078]">
            Sincronización incluida en el plan Pro · Sin costo de instalación · Sin permanencia
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿Qué es una reserva doble y por qué pasa?
            </h2>
            <p className={body}>
              Es cuando dos huéspedes reservan la misma unidad en fechas que se superponen.
              Pasa cuando el alojamiento está en varios canales y la disponibilidad se maneja
              por separado:
            </p>
            <ul className="mt-5 space-y-2 text-[#47606A]">
              {[
                "10:00 · Entra una reserva por Airbnb para una cabaña, del 10 al 15 de enero.",
                "Estás atendiendo huéspedes y todavía no bloqueaste Booking.",
                "10:30 · Otra familia reserva la misma cabaña en Booking, mismas fechas.",
                "Resultado: dos reservas para una sola unidad, y a resolverlo con los huéspedes.",
              ].map((t) => (
                <li key={t} className="rounded-2xl bg-white px-4 py-3">
                  {t}
                </li>
              ))}
            </ul>
            <p className={body}>
              Sincronizar los calendarios baja ese riesgo y te saca la dependencia de acordarte
              de bloquear cada fecha a mano.
            </p>
          </div>
        </section>

        <section id="ical" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Qué es iCal y cómo funciona?
          </h2>
          <p className={body}>
            iCal (iCalendar) es un formato estándar para compartir calendarios entre
            plataformas. En turismo se usa para avisar qué fechas están ocupadas: cada
            calendario genera un enlace que otro lee cada cierto tiempo. Para que funcione en
            las dos direcciones, configurás la importación y la exportación en cada canal. No
            hace falta saber de tecnología: es copiar y pegar enlaces, y te acompañamos en la
            configuración.
          </p>
          <Table
            head={["Dirección", "Frecuencia"]}
            rows={[
              ["Airbnb → Nos Quedamos", "Cada 15 minutos"],
              ["Booking → Nos Quedamos", "Cada 15 minutos"],
              ["Nos Quedamos → Airbnb", "Según la frecuencia de Airbnb"],
              ["Nos Quedamos → Booking", "Según la frecuencia de Booking"],
            ]}
          />
          <p className={body}>
            En Nos Quedamos cada unidad tiene su propio enlace iCal. Ese enlace publica todas
            las fechas ocupadas de la unidad: reservas directas, reservas cargadas a mano,
            bloqueos y lo que se importó de otros canales. Así, una reserva de Airbnb llega a
            Booking a través de Nos Quedamos, y al revés.
          </p>
          <p className={note}>
            La sincronización por iCal no es en tiempo real: cada plataforma decide cuándo lee
            los calendarios que tiene conectados.
          </p>
        </section>

        <section id="conectar" className="scroll-mt-20 bg-white">
          <div className="mx-auto max-w-6xl px-5 pb-20">
            <h2 className={h2} style={display}>
              Cómo conectar Airbnb y Booking con tu motor de reservas
            </h2>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <Steps
                title="Airbnb"
                steps={[
                  "En tu cuenta de anfitrión, abrí el anuncio de la unidad y entrá a la configuración de calendario o disponibilidad.",
                  "Buscá la opción para exportar el calendario y copiá el enlace iCal.",
                  "En el panel de Nos Quedamos, pegalo en la sincronización de esa unidad y guardá.",
                  "Copiá el enlace iCal de esa unidad en Nos Quedamos.",
                  "En Airbnb, buscá la opción para importar o conectar un calendario externo y pegalo.",
                  "Verificá que las fechas ocupadas coincidan en los dos calendarios.",
                ]}
              />
              <Steps
                title="Booking"
                steps={[
                  "En la extranet, elegí la propiedad y entrá a las opciones de calendario y disponibilidad.",
                  "Buscá la sincronización de calendarios y exportá el enlace iCal de la unidad.",
                  "Pegalo en la sincronización de esa unidad en Nos Quedamos.",
                  "Copiá el enlace iCal de Nos Quedamos y cargalo en la importación de calendarios de Booking.",
                  "Revisá que la disponibilidad coincida con tus reservas.",
                ]}
              />
            </div>
            <p className={note}>
              Los nombres y la ubicación de las opciones pueden variar según la versión de cada
              plataforma. En Booking, la sincronización depende del tipo de alojamiento y de
              cómo está cargado tu inventario.
            </p>
            <div className="mt-8">
              <Cta link={cta} />
            </div>
          </div>
        </section>

        <section className="bg-[#0B2A33] text-white">
          <div className="mx-auto grid max-w-6xl gap-6 px-5 py-20 md:grid-cols-3">
            <h2 className={h2 + " md:col-span-3"} style={display}>
              ¿Qué pasa cuando entra una reserva?
            </h2>
            {[
              [
                "En Airbnb",
                "Airbnb la publica en su calendario. En su próxima consulta, Nos Quedamos la importa y bloquea esas fechas en tu motor de reservas. Booking la ve cuando vuelve a leer tu enlace.",
              ],
              [
                "En Booking",
                "Nos Quedamos lee el calendario de Booking cada 15 minutos. Con la ocupación importada, tu motor deja de ofrecer esas fechas para esa unidad, y Airbnb las bloquea en su próxima lectura.",
              ],
              [
                "Directa",
                "El huésped reserva desde tu motor de reservas y paga la seña. Las fechas quedan ocupadas en Nos Quedamos, y Airbnb y Booking las bloquean cuando vuelven a leer tu enlace.",
              ],
            ].map(([t, d]) => (
              <article key={t} className="rounded-3xl bg-white/10 p-6">
                <h3 className="text-lg">{t}</h3>
                <p className="mt-2 text-white/80">{d}</p>
              </article>
            ))}
            <p className="text-white/70 md:col-span-3">
              Cómo se confirma sola una reserva pagada:{" "}
              <Link
                href="/motor-de-reservas-mercado-pago"
                className="font-semibold text-[#22D3EE] underline underline-offset-4"
              >
                motor de reservas con Mercado Pago
              </Link>
              .
            </p>
          </div>
        </section>

        <section id="limites" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Qué sincroniza iCal y qué no?
          </h2>
          <Table
            head={["Información", "¿Se sincroniza?"]}
            rows={[
              ["Fechas ocupadas y bloqueos", "Sí"],
              ["Fechas liberadas en el calendario de origen", "Sí, en la próxima lectura"],
              ["Precios, tarifas y promociones", "No"],
              ["Nombre, teléfono y correo del huésped", "No"],
              ["Pagos y señas", "No"],
              ["Fotos, descripciones y políticas", "No"],
              ["Mensajes con los huéspedes", "No"],
            ]}
          />
          <p className={body}>
            Seguís manejando tarifas, condiciones y la comunicación dentro de cada plataforma:
            si cambiás el precio de una cabaña en Nos Quedamos, no cambia en Airbnb ni en
            Booking.
          </p>
          <h3 className="mt-12 text-2xl" style={display}>
            ¿iCal elimina del todo las reservas dobles?
          </h3>
          <p className={body}>
            No. Reduce el riesgo, pero entre una lectura y otra una unidad puede seguir
            figurando libre en otro canal. Si a las 14:00 entra una reserva directa y Airbnb
            todavía no leyó tu calendario, alguien podría reservar las mismas fechas a las
            14:03. Por eso, en temporada alta y para reservas de último momento, conviene sumar
            buenas prácticas.
          </p>
          <p className={note}>
            Si una importación falla, el panel te muestra el error en esa conexión.
          </p>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              Varias cabañas en un mismo complejo
            </h2>
            <p className={body}>
              Conectá cada unidad física con su publicación: la Cabaña del Río de Nos Quedamos
              con la Cabaña del Río de Airbnb y de Booking. Si una familia reserva esa cabaña,
              las demás siguen libres.
            </p>
            <p className={body}>
              Si publicás varias unidades iguales bajo una sola publicación (por ejemplo, cinco
              bungalows idénticos), un calendario de fechas ocupadas puede no alcanzar para
              reflejar cuántas quedan libres. Consultanos antes de configurarlo. Para
              complejos, mirá también nuestro{" "}
              {a("/motor-de-reservas-para-cabanas", "motor de reservas para cabañas")}.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            Buenas prácticas para evitar reservas dobles
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {[
              [
                "Un calendario central",
                "Revisá siempre el mismo y cargá ahí las reservas directas.",
              ],
              [
                "Cada unidad con su publicación",
                "Una conexión cruzada bloquea la cabaña equivocada.",
              ],
              [
                "Las dos direcciones",
                "Importá el calendario de cada canal y cargá el tuyo en ellos.",
              ],
              [
                "WhatsApp al calendario",
                "Un chat no bloquea fechas: cargá la reserva apenas se confirma.",
              ],
              [
                "Último momento",
                "Para el mismo día o fechas muy pedidas, revisá los otros canales.",
              ],
              [
                "Cancelaciones y cambios",
                "Comprobá que las fechas se liberen en todos los calendarios.",
              ],
              [
                "Sin conexiones duplicadas",
                "No cargues dos veces el mismo calendario por distintos enlaces.",
              ],
              [
                "Enlaces privados",
                "Compartí tus enlaces iCal solo con tus plataformas, nunca en público.",
              ],
            ].map(([t, d]) => (
              <li key={t} className="flex gap-3 rounded-2xl bg-[#F5F8F9] p-5">
                <Check size={20} className="mt-0.5 shrink-0 text-[#0095B3]" />
                <span>
                  <strong className="block">{t}</strong>
                  <span className="text-[#47606A]">{d}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-[#F5F8F9]">
          <div className="mx-auto max-w-4xl px-5 py-20">
            <h2 className={h2} style={display}>
              ¿iCal o channel manager?
            </h2>
            <Table
              head={["Característica", "iCal en Nos Quedamos", "Channel manager con API"]}
              rows={[
                ["Fechas ocupadas", "Sí", "Generalmente sí"],
                ["Tarifas", "No", "Según integración"],
                ["Datos de huéspedes", "No", "Según integración"],
                ["Inventario por cantidad", "Limitado", "Según integración"],
                ["Actualización", "Periódica", "Puede ser más inmediata"],
                ["Configuración", "Enlaces de calendario", "Conexión con cada plataforma"],
              ]}
            />
            <p className={body}>
              Si tenés un complejo chico, manejás cada unidad por separado y lo que necesitás
              es tener las fechas al día, iCal suele alcanzar. Si querés cambiar tarifas de
              todos los canales desde un lugar o tenés inventarios complejos, conviene evaluar
              un channel manager. Mientras tanto, cada reserva directa no paga comisión: mirá
              cuánto podrías ahorrar con nuestro{" "}
              {a("/motor-de-reservas-sin-comisiones", "motor de reservas sin comisiones")}.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-4xl px-5 py-20">
          <h2 className={h2} style={display}>
            ¿Cuánto cuesta?
          </h2>
          <p className={body}>
            La sincronización está incluida en el plan Pro, a {ars(plans.pro.price)} por mes,
            sin costo adicional.
          </p>
          <Table
            head={["Función", "Base", "Pro"]}
            rows={[
              ["Precio mensual", ars(plans.base.price), ars(plans.pro.price)],
              ["Motor de reservas y calendario", "✓", "✓"],
              ["Reservas cargadas a mano", "✓", "✓"],
              ["Sincronización con Airbnb y Booking", "—", "✓"],
              ["Importación cada 15 minutos", "—", "✓"],
              ["Enlace iCal por unidad", "—", "✓"],
              ["Cobro con Mercado Pago", "—", "✓"],
              ["Dominio .com.ar incluido", "—", "✓"],
              ["Configuración inicial sin costo", "✓", "✓"],
            ]}
          />
          <div className="mt-8">
            <Cta link={cta} />
          </div>
        </section>

        <section id="preguntas" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-20">
          <h2 className={h2} style={display}>
            Preguntas frecuentes sobre la sincronización de Airbnb y Booking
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
              Todos tus canales, con la disponibilidad conectada
            </h2>
            <p className="mt-4 text-lg text-white/80">
              Seguí recibiendo huéspedes de Airbnb y Booking mientras armás tu canal directo.
              Nosotros te acompañamos en la configuración.
            </p>
            <div className="mt-8">
              <Cta link={cta} light />
            </div>
            <p className="mt-4 text-sm text-white/60">
              Plan Pro · Sin costo de instalación · Sin comisión por reserva · Sin permanencia
            </p>
            <p className="mt-10 text-xs text-white/40">Actualizado en diciembre de 2026.</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
