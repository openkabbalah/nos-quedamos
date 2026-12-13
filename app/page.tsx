import type { Metadata } from "next"
import Link from "next/link"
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
import { appUrl } from "@/lib/supabase/config"
import "@fontsource-variable/fraunces"

export const dynamic = "force-dynamic"
export const metadata: Metadata = {
  title: "Nos Quedamos · Reservas directas para cabañas y alojamientos",
  description:
    "Tu página de reservas con calendario, señas y panel de gestión. Sin comisión por reserva. 15 días gratis y precio fundador para los primeros 10 alojamientos.",
  robots: { index: true, follow: true },
  metadataBase: new URL(appUrl),
  openGraph: {
    title: "Nos Quedamos · Que reserven directo con vos",
    description: "Sin comisiones. 15 días gratis. Precio fundador para los primeros 10.",
    images: ["/alma-calma/p153.jpg"],
    locale: "es_AR",
    type: "website",
  },
}

// Marco de navegador para los videos de escritorio.
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-2xl shadow-black/10">
      <div className="flex items-center gap-2 border-b border-black/5 bg-[#f3efe8] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#e6a39b]" />
        <span className="size-2.5 rounded-full bg-[#e7c98f]" />
        <span className="size-2.5 rounded-full bg-[#a9cba4]" />
        <span className="mx-auto rounded-md bg-white/80 px-6 py-0.5 text-xs text-[#6b6f69]">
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

const display = { fontFamily: '"Fraunces Variable", Georgia, serif' }

function contact(text: string) {
  const phone = (process.env.PLATFORM_WHATSAPP ?? "").replace(/\D/g, "")
  if (phone) return "https://wa.me/" + phone + "?text=" + encodeURIComponent(text)
  const mail = process.env.PLATFORM_CONTACT || "fer.raspo@gmail.com"
  return (
    "mailto:" +
    mail +
    "?subject=" +
    encodeURIComponent("Nos Quedamos") +
    "&body=" +
    encodeURIComponent(text)
  )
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
  ["Te armamos la página", "Con tus fotos, tus unidades y tus tarifas. Vos revisás y listo."],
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
  "Página de reservas con tu marca",
  "Calendario y panel de gestión",
  "Señas por transferencia y WhatsApp",
  "Tarifas por temporada, promociones y cupones",
  "Equipo con permisos (recepción, limpieza)",
  "Informes y fichas de clientes",
  "Avisos por mail a huéspedes y a vos: reserva, confirmación, recordatorio, llegada y reseña",
]
const pro = [
  "Todo lo de Base",
  "4 diseños de página a elección",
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
    "No. Tu página de reservas ya es tu web. Con Pro te incluimos un dominio .com.ar (tunombre.com.ar) configurado. Si querés una web a medida con diseño propio, como almacalma.com.ar, tenés 20% de descuento.",
  ],
] as const

export default async function Landing() {
  const left = await foundersLeft()
  const founderLink = contact(
    "Hola, quiero ser uno de los 10 fundadores de Nos Quedamos. Mi alojamiento es: ",
  )
  return (
    <div className="overflow-x-clip bg-[#fbf8f3] text-[#1f2421]">
      <header className="sticky top-0 z-30 border-b border-black/5 bg-[#fbf8f3]/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Link
            href="/"
            className="text-xl font-semibold whitespace-nowrap text-primary"
            style={display}
          >
            Nos Quedamos
          </Link>
          <nav className="hidden gap-7 text-sm whitespace-nowrap lg:flex">
            <a href="#por-que">Por qué</a>
            <a href="#demo">Miralo</a>
            <a href="#planes">Planes</a>
            <a href="#fundadores">Fundadores</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/panel" className="hidden sm:block">
              Ingresá
            </Link>
            <a
              href={founderLink}
              className="rounded-full bg-primary px-4 py-2 font-semibold whitespace-nowrap text-white"
            >
              Quiero probarlo
            </a>
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-12 pb-16 lg:grid-cols-[1.05fr_1fr] lg:pt-20">
        <div>
          {left !== null && left > 0 && (
            <a
              href="#fundadores"
              className="inline-flex items-center gap-2 rounded-full bg-[#f6e3d4] px-4 py-1.5 text-sm font-semibold text-[#874224]"
            >
              <Sparkles size={15} /> Quedan {left} de 10 lugares de fundador
            </a>
          )}
          <h1
            className="mt-6 text-[2.7rem] leading-[1.05] tracking-tight text-primary sm:text-6xl"
            style={display}
          >
            Que tus huéspedes reserven directo con vos.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4b514c]">
            Tu página de reservas con disponibilidad en tiempo real, cobro de seña y un panel
            para gestionar todo. Sin comisión por reserva, sin idas y vueltas por WhatsApp.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={founderLink}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-semibold text-white shadow-lg shadow-primary/20"
            >
              Probalo 15 días gratis <ArrowRight size={18} />
            </a>
            <Link
              href="/alma-calma"
              className="font-semibold text-primary underline underline-offset-4"
            >
              Ver una página real
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#6b6f69]">
            <span>✓ Sin costo de instalación</span>
            <span>✓ Sin permanencia</span>
            <span>✓ Te lo dejamos cargado</span>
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
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <BadgeCheck size={18} /> Nueva reserva confirmada
            </p>
            <p className="mt-1 text-sm">Bungalow Superior · 5 noches</p>
            <p className="text-sm text-[#6b6f69]">Seña cobrada $ 150.000</p>
          </div>
          <div className="absolute -top-5 right-4 rounded-2xl bg-white px-4 py-3 text-sm shadow-xl sm:-right-6">
            <strong className="block text-2xl text-primary" style={display}>
              0%
            </strong>
            comisión por reserva
          </div>
        </div>
      </section>

      <section id="por-que" className="scroll-mt-20 bg-primary text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-[#e7b48f] uppercase">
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
                  <Check size={20} className="mt-0.5 shrink-0 text-[#e7b48f]" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <Savings />
        </div>
      </section>

      <section className="border-b border-black/5 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-accent uppercase">
            Por qué Nos Quedamos
          </p>
          <h2 className="mt-3 max-w-3xl text-4xl leading-tight text-primary" style={display}>
            Más reservas, menos mensajes y la tranquilidad de que todo funciona solo.
          </h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(([Icon, title, body], i) => (
              <article
                key={title}
                className={
                  "rounded-3xl p-7 " +
                  (i === 0 ? "bg-[#f6e3d4]" : i === 5 ? "bg-[#e6efe7]" : "bg-[#fbf8f3]")
                }
              >
                <span className="grid size-12 place-items-center rounded-2xl bg-white text-primary shadow-sm">
                  <Icon size={22} />
                </span>
                <h3 className="mt-5 text-xl">{title}</h3>
                <p className="mt-2 leading-relaxed text-[#4b514c]">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="scroll-mt-20 bg-[#fbf8f3]">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-accent uppercase">
            Miralo funcionando
          </p>
          <h2 className="mt-3 max-w-3xl text-4xl leading-tight text-primary" style={display}>
            Así reservan tus huéspedes. Así lo manejás vos.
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
                <strong>Tu página de reservas.</strong>{" "}
                <span className="text-[#4b514c]">
                  El huésped elige fechas, ve qué está libre y el precio final, y deja la seña.
                  Sin escribirte.
                </span>
              </figcaption>
            </figure>
            <figure className="mx-auto w-full max-w-[300px]">
              <div className="overflow-hidden rounded-[2.4rem] border-[10px] border-[#1f2421] bg-[#1f2421] shadow-2xl">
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
                <span className="text-[#4b514c]">donde reservan la mayoría.</span>
              </figcaption>
            </figure>
          </div>
          <figure className="mt-14">
            <Frame>
              <LoopVideo
                src="/videos/panel.mp4"
                poster="/videos/panel.jpg"
                label="El panel: calendario, ficha de reserva, reseñas y diseño"
              />
            </Frame>
            <figcaption className="mt-4">
              <strong>Tu panel.</strong>{" "}
              <span className="text-[#4b514c]">
                Todas las reservas en un calendario, la ficha de cada huésped con un toque, sus
                reseñas y el diseño de tu página. Desde la compu o el celular.
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="como" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
        <h2 className="text-4xl text-primary" style={display}>
          Arrancás en días, no en meses.
        </h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(([title, body], i) => (
            <li key={title} className="rounded-3xl bg-white p-7 shadow-sm">
              <span className="text-5xl text-accent" style={display}>
                {i + 1}
              </span>
              <h3 className="mt-3 text-xl">{title}</h3>
              <p className="mt-2 text-[#4b514c]">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-14 grid items-center gap-8 overflow-hidden rounded-[2rem] bg-primary text-white md:grid-cols-2">
          <div className="p-8 sm:p-12">
            <Palette className="text-[#f6e3d4]" />
            <h3 className="mt-4 text-3xl" style={display}>
              Una página que da ganas de reservar.
            </h3>
            <p className="mt-4 text-white/80">
              Elegí entre 4 diseños (Clásica, Galería, Explorar y Compacta) y cambialo cuando
              quieras desde tu panel. Tus fotos, tus colores, tu logo.
            </p>
            <Link
              href="/alma-calma"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-primary"
            >
              Mirá Alma Calma <ArrowRight size={17} />
            </Link>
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

      <section id="fundadores" className="scroll-mt-20 bg-[#1f2a24] text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-[#e7b48f] uppercase">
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
                        (i < 10 - left ? "bg-[#e7b48f]" : "bg-white/15")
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
              href={founderLink}
              className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#e7b48f] px-7 py-4 font-semibold text-[#1f2a24]"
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
                <Icon className="mt-1 shrink-0 text-[#e7b48f]" />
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
        <h2 className="text-center text-4xl text-primary" style={display}>
          Precios claros, sin comisiones.
        </h2>
        <p className="mt-3 text-center text-[#4b514c]">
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
                (featured ? "bg-primary text-white shadow-2xl shadow-primary/25" : "bg-white")
              }
            >
              {featured && (
                <span className="absolute -top-3 right-6 rounded-full bg-[#e7b48f] px-3 py-1 text-xs font-bold text-[#1f2a24]">
                  Recomendado
                </span>
              )}
              <h3 className="text-2xl" style={display}>
                {name}
              </h3>
              <p className={featured ? "text-white/75" : "text-[#6b6f69]"}>{tagline}</p>
              <p className="mt-6">
                <span className="text-4xl font-semibold">
                  $ {founder.toLocaleString("es-AR")}
                </span>{" "}
                / mes
              </p>
              <p className={"text-sm " + (featured ? "text-white/75" : "text-[#6b6f69]")}>
                Precio fundador por 12 meses · <s>$ {regular.toLocaleString("es-AR")}</s>
              </p>
              <ul className="mt-6 space-y-3">
                {items.map((i) => (
                  <li key={i} className="flex gap-2">
                    <Check
                      size={18}
                      className={
                        "mt-0.5 shrink-0 " + (featured ? "text-[#e7b48f]" : "text-primary")
                      }
                    />
                    {i}
                  </li>
                ))}
              </ul>
              <a
                href={contact("Hola, quiero probar el plan " + name + " de Nos Quedamos.")}
                className={
                  "mt-8 block rounded-full py-3.5 text-center font-semibold " +
                  (featured ? "bg-white text-primary" : "bg-primary text-white")
                }
              >
                Empezar con {name}
              </a>
            </article>
          ))}
        </div>
        <p className="mx-auto mt-8 w-fit rounded-full bg-[#f6e3d4] px-5 py-2 text-center text-sm font-semibold text-[#874224]">
          Pagando el año, te regalamos 2 meses
        </p>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-sm text-[#6b6f69]">
          <CreditCard size={16} /> El abono se paga con tarjeta por Mercado Pago, en débito
          automático.
        </p>
      </section>

      <section id="preguntas" className="scroll-mt-20 border-t border-black/5 bg-white">
        <div className="mx-auto max-w-3xl px-5 py-20">
          <h2 className="text-4xl text-primary" style={display}>
            Preguntas frecuentes
          </h2>
          <div className="mt-8 divide-y">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                  {q}
                  <span className="text-2xl text-primary transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-[#4b514c]">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 text-center">
        <h2 className="mx-auto max-w-2xl text-4xl text-primary sm:text-5xl" style={display}>
          Tu próxima reserva puede llegar sola.
        </h2>
        <a
          href={founderLink}
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 font-semibold text-white"
        >
          Probalo 15 días gratis <ArrowRight size={18} />
        </a>
      </section>

      <footer className="border-t border-black/5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-[#6b6f69]">
          <span style={display} className="text-base text-primary">
            Nos Quedamos
          </span>
          <div className="flex flex-wrap gap-6">
            <Link href="/panel">Ingresá a tu panel</Link>
            <Link href="/privacidad">Privacidad</Link>
            <Link href="/terminos">Términos</Link>
            <Link href="/estado">Estado del sistema</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
