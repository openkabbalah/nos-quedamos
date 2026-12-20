import { ReferralBanner } from "@/components/referrals/public"
import type { Metadata } from "next"
import Image from "next/image"
import {
  ArrowRight,
  BadgeCheck,
  CalendarSync,
  Check,
  CreditCard,
  Handshake,
  HeartHandshake,
  Leaf,
  MessageCircle,
  MessageCircleOff,
  Moon,
  Palette,
  Percent,
  Sparkles,
  Wallet,
} from "lucide-react"
import { backend } from "@/lib/booking-server"
import { Savings } from "@/components/landing/savings"
import { LoopVideo } from "@/components/landing/loop-video"
import {
  JsonLd,
  SiteFooter,
  SiteHeader,
  MarketingExitLink,
  contact,
  display,
  faqJsonLd,
  landingTheme,
  organizationJsonLd,
  webPageJsonLd,
  site,
  softwareJsonLd,
} from "@/components/landing/site"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  other: { "facebook-domain-verification": "wc7orqhpi8svhuvc4dgfxn3ocqacux" },
  title: "Nos Quedamos | Motor de reservas sin comisiones en Argentina",
  description:
    "Tu propio motor de reservas: el huésped ve fechas libres y precio final, paga la seña y la reserva te llega confirmada. Sin comisión por reserva, con Mercado Pago y sincronizado con Airbnb y Booking. Desde $49.000 por mes. 15 días gratis.",
  robots: { index: true, follow: true },
  metadataBase: new URL(site),
  alternates: { canonical: "/" },
  openGraph: {
    title: "Nos Quedamos · Menos esfuerzo, más reservas confirmadas",
    description:
      "Motor de reservas sin comisiones para cabañas y alojamientos. 15 días gratis.",
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "website",
    url: site,
  },
}

// Marco de navegador para los videos de escritorio.
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl shadow-black/10">
      <div className="flex items-center gap-2 border-b border-black/5 bg-[#F7F7F7] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#e6a39b]" />
        <span className="size-2.5 rounded-full bg-[#e7c98f]" />
        <span className="size-2.5 rounded-full bg-[#a9cba4]" />
        <span className="mx-auto rounded-md bg-white/80 px-6 py-0.5 text-xs text-[#717171]">
          nosquedamos.com.ar
        </span>
      </div>
      {children}
    </div>
  )
}

async function foundersLeft() {
  try {
    const { count } = await backend()
      .from("organizations")
      .select("id", { count: "exact", head: true })
      .not("founder_number", "is", null)
    return count == null ? null : Math.max(0, 10 - count)
  } catch {
    return null
  }
}

const reasons = [
  [
    Moon,
    "Reservan a cualquier hora",
    "A las 2 de la mañana, en la playa o en el trabajo: ven precio y disponibilidad, eligen y reservan. Quien pregunta y espera respuesta, muchas veces termina reservando en otro lado.",
  ],
  [
    MessageCircleOff,
    "Chau a las mil consultas por WhatsApp",
    "Se terminan el “¿tenés lugar?”, “¿cuánto sale?” y “pasame el CBU”. Tu teléfono deja de ser un call center y vos recuperás tu tiempo.",
  ],
  [
    Wallet,
    "La seña entra sola",
    "Con tarjeta por Mercado Pago la reserva se confirma automáticamente. Con transferencia, el huésped sube el comprobante y vos solo verificás.",
  ],
  [
    CalendarSync,
    "Todo en un solo lugar, cero sobreventas",
    "Tu página, tus reservas por WhatsApp, Airbnb y Booking en el mismo calendario. Una reserva en cualquier lado bloquea las fechas en todos.",
  ],
  [
    HeartHandshake,
    "Los huéspedes son tuyos",
    "En las plataformas, el cliente es de ellas. Acá sus datos quedan en tu panel y podés invitarlos a volver con un cupón.",
  ],
  [
    Leaf,
    "Más paz mental",
    "Recordatorios automáticos, check-in online, reseñas que se piden solas y todo el negocio en tu celular. Menos planillas, menos olvidos, menos estrés.",
  ],
] as const

const steps = [
  [
    "Te lo dejamos funcionando",
    "Con tus fotos, tus unidades y tus tarifas. Vos revisás y listo.",
  ],
  [
    "Compartís tu enlace",
    "En Instagram, en tu WhatsApp, en Google. nosquedamos.com.ar/tu-alojamiento o tu propio dominio.",
  ],
  [
    "Reservan solos",
    "Eligen fechas, pagan la seña y te llega el aviso. Recordatorios y check-in, automáticos.",
  ],
] as const

const base = [
  "Motor de reservas con tu marca",
  "Calendario y panel de gestión",
  "Señas por transferencia y WhatsApp",
  "Tarifas por temporada, promociones y cupones",
  "Equipo con permisos (recepción, limpieza)",
  "Informes y fichas de clientes",
  "Avisos por mail a huéspedes y a vos: reserva, confirmación, recordatorio, llegada y reseña",
]
const pro = [
  "Todo lo de Base",
  "4 diseños a elección",
  "Sincronización con Airbnb y Booking",
  "Cobro con tarjeta por Mercado Pago y confirmación automática",
  "Tu dominio .com.ar incluido: lo registramos y lo dejamos funcionando",
  "20% de descuento si querés una web a medida",
  "Reseñas verificadas y de Google en tu página",
  "Mensajes automáticos por WhatsApp (en desarrollo, listos el 23/12)",
]

const faqs = [
  [
    "¿Tengo que dejar Airbnb o Booking?",
    "No. Con el plan Pro sincronizamos los calendarios para que una reserva en cualquier lado bloquee las fechas en todos. La idea es que cada vez más reservas te lleguen directo.",
  ],
  [
    "¿Cobran comisión por reserva?",
    "No. Pagás el abono mensual y nada más. La seña la cobrás vos, directo en tu cuenta.",
  ],
  [
    "¿Hay permanencia o costo de instalación?",
    "No. Es mes a mes, sin costo de instalación. Si no te sirve, lo das de baja. Si pagás el año por adelantado, te regalamos 2 meses.",
  ],
  [
    "¿Qué pasa después de los 15 días gratis?",
    "Durante la prueba usás todo el plan Pro. Al terminar elegís Base o Pro. Si sos de los primeros 10, tu precio fundador queda congelado por 12 meses.",
  ],
  [
    "¿Necesito tener página web?",
    "No. Tu motor de reservas ya funciona como tu web. Con Pro te incluimos un dominio .com.ar (tunombre.com.ar) configurado. Si querés una web a medida con diseño propio, como almacalma.com.ar, tenés 20% de descuento.",
  ],
] as const

export default async function Landing() {
  const left = await foundersLeft()
  const founderLink = contact(
    "Hola, quiero ser uno de los 10 fundadores de Nos Quedamos. Mi alojamiento es: ",
  )
  return (
    <div className="overflow-x-clip bg-white text-[#222]" style={landingTheme}>
      <JsonLd data={softwareJsonLd()} />
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={webPageJsonLd("/", metadata.title as string, metadata.description!)} />
      <JsonLd data={faqJsonLd(faqs)} />
      <SiteHeader
        cta={founderLink}
        nav={[
          ["#por-que", "Por qué"],
          ["#demo", "Miralo"],
          ["#planes", "Planes"],
          ["#fundadores", "Fundadores"],
          ["#preguntas", "Preguntas"],
        ]}
      />
      <ReferralBanner />

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          {left !== null && left > 0 && (
            <a
              href="#fundadores"
              className="inline-flex items-center gap-2 rounded-full bg-[#E6FBFE] px-4 py-1.5 text-sm font-semibold text-[#075E6E]"
            >
              <Sparkles size={15} /> Quedan {left} de 10 lugares de fundador
            </a>
          )}
          <p className="mt-6 text-sm font-semibold tracking-wide text-[#0095B3]">
            Motor de reservas directas para cabañas y alojamientos en Argentina
          </p>
          <h1
            className="mt-3 text-[2.7rem] leading-[1.05] tracking-tight text-[#222] sm:text-6xl"
            style={display}
          >
            Menos esfuerzo, más reservas confirmadas.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#484848]">
            Tu propio motor de reservas, sin comisiones. El huésped ve fechas libres y precio
            final, paga la seña y la reserva te llega confirmada. Sincronizá Airbnb y Booking
            con el plan Pro.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              data-meta-lead="Prueba - Portada"
              href={founderLink}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-semibold text-[#05333D] shadow-lg shadow-primary/30"
            >
              Probalo 15 días gratis <ArrowRight size={18} />
            </a>
            <MarketingExitLink
              href="/alma-calma"
              className="font-semibold text-[#222] underline underline-offset-4"
            >
              Ver una página real
            </MarketingExitLink>
          </div>
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#717171]">
            <span>Desde $49.000 por mes</span>
            <span>✓ Sin comisión por reserva</span>
            <span>✓ Sin instalación ni permanencia</span>
            <span>✓ 15 días gratis</span>
          </p>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-[2rem] shadow-2xl shadow-black/15">
            <Image
              priority
              src="/alma-calma/p153.jpg"
              alt="Bungalows de Alma Calma entre los árboles"
              width={1400}
              height={1050}
              className="aspect-[4/3.6] w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 left-4 w-64 rounded-2xl bg-white p-4 shadow-xl sm:-left-8">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#222]">
              <BadgeCheck size={18} /> Nueva reserva confirmada
            </p>
            <p className="mt-1 text-sm">Bungalow Superior · 5 noches</p>
            <p className="text-sm text-[#717171]">Seña cobrada $ 150.000</p>
          </div>
          <div className="absolute -top-5 right-4 rounded-2xl bg-white px-4 py-3 text-sm shadow-xl sm:-right-6">
            <strong className="block text-2xl text-[#222]" style={display}>
              0%
            </strong>
            comisión por reserva
          </div>
        </div>
      </section>

      <section id="por-que" className="scroll-mt-20 bg-[#222] text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-[#22D3EE] uppercase">
              La cuenta que nadie te hace
            </p>
            <h2 className="mt-4 text-4xl leading-tight sm:text-5xl" style={display}>
              Cada reserva en Booking o Airbnb te cuesta un 15%.
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-white/80">
              Booking cobra alrededor del 15% por reserva y Airbnb pasó en 2026 a cobrarle a la
              mayoría de los anfitriones un 15,5%. En una estadía de $ 500.000, eso son unos $
              75.000 que se van. Con Nos Quedamos pagás un abono fijo y cada reserva directa
              queda entera para vos.
            </p>
            <ul className="mt-6 space-y-2 text-white/90">
              {[
                "0% de comisión por reserva, siempre",
                "Con un par de reservas directas por mes, el abono se paga solo",
                "No hace falta dejar las plataformas: las conectás",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check size={20} className="mt-0.5 shrink-0 text-[#22D3EE]" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <Savings />
        </div>
      </section>

      <section className="border-b border-black/5 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#0095B3] uppercase">
            Por qué Nos Quedamos
          </p>
          <h2 className="mt-3 max-w-3xl text-4xl leading-tight text-[#222]" style={display}>
            Más reservas, menos mensajes y la tranquilidad de que todo funciona solo.
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(([Icon, title, body], i) => (
              <article
                key={title}
                className={"rounded-3xl p-7 " + (i === 0 ? "bg-[#E6FBFE]" : "bg-[#F7F7F7]")}
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-white text-[#222] shadow-sm">
                  <Icon size={22} />
                </span>
                <h3 className="mt-5 text-xl">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#484848]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="scroll-mt-20 bg-[#F7F7F7]">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#0095B3] uppercase">
            Miralo funcionando
          </p>
          <h2 className="mt-3 max-w-3xl text-4xl leading-tight text-[#222]" style={display}>
            Así reservan tus huéspedes, sin escribirte.
          </h2>
          <div className="mt-12 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
            <figure>
              <Frame>
                <LoopVideo
                  src="/videos/huesped.mp4"
                  poster="/videos/huesped.jpg"
                  label="Un huésped elige fechas y reserva en la página de Alma Calma"
                />
              </Frame>
              <figcaption className="mt-4">
                <strong>Tu motor de reservas.</strong>{" "}
                <span className="text-[#484848]">
                  El huésped elige fechas, ve qué está libre y el precio final, y deja la seña.
                  Sin escribirte.
                </span>
              </figcaption>
            </figure>
            <figure className="mx-auto w-full max-w-[300px]">
              <div className="overflow-hidden rounded-[2.4rem] border-[10px] border-[#222] bg-[#222] shadow-2xl">
                <div className="overflow-hidden rounded-[1.7rem]">
                  <LoopVideo
                    src="/videos/celular.mp4"
                    poster="/videos/celular.jpg"
                    label="La misma reserva desde el celular"
                  />
                </div>
              </div>
              <figcaption className="mt-4 text-center">
                <strong>Pensada para el celular,</strong>{" "}
                <span className="text-[#484848]">donde reservan la mayoría.</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section id="como" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="text-4xl text-[#222]" style={display}>
          Arrancás en días, no en meses.
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(([title, body], i) => (
            <li key={title} className="rounded-3xl bg-white p-7 shadow-sm">
              <span className="text-5xl text-[#0095B3]" style={display}>
                {i + 1}
              </span>
              <h3 className="mt-3 text-xl">{title}</h3>
              <p className="mt-2 text-[#484848]">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 grid items-center gap-8 overflow-hidden rounded-[2rem] bg-[#222] text-white md:grid-cols-2">
          <div className="p-8 sm:p-12">
            <Palette className="text-[#22D3EE]" />
            <h3 className="mt-4 text-3xl" style={display}>
              Una página que da ganas de reservar.
            </h3>
            <p className="mt-4 text-white/80">
              Elegí entre 4 diseños (Clásica, Galería, Explorar y Compacta) y cambialo cuando
              quieras desde tu panel. Tus fotos, tus colores, tu logo.
            </p>
            <MarketingExitLink
              href="/alma-calma"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-semibold text-[#05333D]"
            >
              Mirá Alma Calma <ArrowRight size={17} />
            </MarketingExitLink>
          </div>
          <div className="grid h-full grid-cols-2 gap-2 p-2 md:p-0">
            {["p170", "p125", "p169", "p121"].map((f) => (
              <Image
                key={f}
                src={"/alma-calma/" + f + ".jpg"}
                alt="Alma Calma"
                width={700}
                height={700}
                className="aspect-square h-full w-full rounded-2xl object-cover md:rounded-none"
              />
            ))}
          </div>
        </div>
      </section>

      <section id="fundadores" className="scroll-mt-20 bg-[#0B2A33] text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-[#22D3EE] uppercase">
              Programa fundadores
            </p>
            <h2 className="mt-4 text-4xl leading-tight sm:text-5xl" style={display}>
              Los primeros 10 alojamientos construyen Nos Quedamos con nosotros.
            </h2>
            {left !== null && (
              <div className="mt-8">
                <div className="flex gap-1.5">
                  {Array.from({ length: 10 }, (_, i) => (
                    <span
                      key={i}
                      className={
                        "h-2.5 flex-1 rounded-full " +
                        (i < 10 - left ? "bg-[#22D3EE]" : "bg-white/15")
                      }
                    />
                  ))}
                </div>
                <p className="mt-3 text-white/75">
                  {left > 0
                    ? left + " lugares disponibles de 10"
                    : "Los 10 lugares ya tienen dueño. ¡Gracias!"}
                </p>
              </div>
            )}
            <a
              data-meta-lead="Prueba - Fundadores"
              href={founderLink}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#22D3EE] px-7 py-4 font-semibold text-[#05333D]"
            >
              <MessageCircle size={18} /> Quiero mi lugar de fundador
            </a>
          </div>
          <ul className="grid gap-4">
            {(
              [
                [
                  Percent,
                  "Precio congelado por 12 meses",
                  "Base a $39.000 en vez de $49.000, o Pro a $59.000 en vez de $79.000.",
                ],
                [
                  Handshake,
                  "Te lo dejamos funcionando",
                  "Cargamos tus fotos, unidades, tarifas y políticas. Vos solo revisás.",
                ],
                [
                  MessageCircle,
                  "Línea directa con quien lo construye",
                  "Nada de tickets: hablás por WhatsApp con el equipo fundador.",
                ],
                [
                  Sparkles,
                  "Tu voz decide qué sigue",
                  "Las próximas funciones salen de lo que necesitan los fundadores.",
                ],
              ] as const
            ).map(([Icon, title, body]) => (
              <li key={title} className="flex gap-4 rounded-2xl bg-white/5 p-5">
                <Icon className="mt-1 shrink-0 text-[#22D3EE]" />
                <div>
                  <h3 className="text-lg">{title}</h3>
                  <p className="mt-1 text-white/70">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="planes" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="text-center text-4xl text-[#222]" style={display}>
          Precios claros, sin comisiones.
        </h2>
        <p className="mt-3 text-center text-[#484848]">
          15 días gratis con todo incluido. Después, mes a mes.
        </p>
        <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
          {(
            [
              ["Base", "Para empezar a recibir reservas directas.", 49000, 39000, base, false],
              [
                "Pro",
                "Para los que también venden en Airbnb y Booking.",
                79000,
                59000,
                pro,
                true,
              ],
            ] as const
          ).map(([name, tagline, regular, founder, items, featured]) => (
            <article
              key={name}
              className={
                "relative rounded-3xl p-8 " +
                (featured
                  ? "bg-[#222] text-white shadow-2xl shadow-black/20"
                  : "bg-white ring-1 ring-black/10")
              }
            >
              {featured && (
                <span className="absolute -top-3 right-6 rounded-full bg-[#22D3EE] px-3 py-1 text-xs font-bold text-[#05333D]">
                  Recomendado
                </span>
              )}
              <h3 className="text-2xl" style={display}>
                {name}
              </h3>
              <p className={featured ? "text-white/75" : "text-[#717171]"}>{tagline}</p>
              <p className="mt-6">
                <span className="text-4xl font-semibold">
                  $ {founder.toLocaleString("es-AR")}
                </span>{" "}
                / mes
              </p>
              <p className={"text-sm " + (featured ? "text-white/75" : "text-[#717171]")}>
                Precio fundador por 12 meses · <s>$ {regular.toLocaleString("es-AR")}</s>
              </p>
              <ul className="mt-6 space-y-3">
                {items.map((i) => (
                  <li key={i} className="flex gap-2">
                    <Check
                      size={18}
                      className={
                        "mt-0.5 shrink-0 " + (featured ? "text-[#22D3EE]" : "text-[#222]")
                      }
                    />
                    {i}
                  </li>
                ))}
              </ul>
              <a
                data-meta-lead={"Probar plan " + name}
                href={contact("Hola, quiero probar el plan " + name + " de Nos Quedamos.")}
                className={
                  "mt-8 block rounded-full py-3.5 text-center font-semibold " +
                  (featured ? "bg-primary text-[#05333D]" : "bg-[#222] text-white")
                }
              >
                Empezar con {name}
              </a>
            </article>
          ))}
        </div>
        <p className="mx-auto mt-8 w-fit rounded-full bg-[#E6FBFE] px-5 py-2 text-center text-sm font-semibold text-[#075E6E]">
          Pagando el año, te regalamos 2 meses
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-[#717171]">
          <CreditCard size={16} /> El abono se paga con tarjeta por Mercado Pago, en débito
          automático.
        </p>
      </section>

      <section id="preguntas" className="scroll-mt-20 border-t border-black/5 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-20">
          <h2 className="text-4xl text-[#222]" style={display}>
            Preguntas frecuentes
          </h2>
          <div className="mt-8 divide-y">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                  {q}
                  <span className="text-2xl text-[#222] transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-[#484848]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-4xl text-[#222] sm:text-5xl" style={display}>
          Tu próxima reserva puede llegar sola.
        </h2>
        <a
          data-meta-lead="Prueba - Cierre"
          href={founderLink}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 font-semibold text-[#05333D]"
        >
          Probalo 15 días gratis <ArrowRight size={18} />
        </a>
      </section>

      <SiteFooter />
    </div>
  )
}
