import Image from "next/image"
import Link from "next/link"
import { cookies } from "next/headers"
import type { ReactNode } from "react"
import { landingTheme } from "@/components/landing/site"
import { rpc } from "@/lib/booking-server"
import { directoryFilters } from "@/lib/directory"
import Editor from "../editor"
import { listings } from "../listings"
import { enabled } from "../server"
import { Clientes } from "./clientes"
import { Fotos } from "./fotos"

export const dynamic = "force-dynamic"
export const metadata = { title: "Publicá gratis tu alojamiento | Nos Quedamos" }

const asistente = (code: string) =>
  "https://wa.me/5493534139487?text=" +
  encodeURIComponent(
    "Quiero publicar mi alojamiento gratis" +
      (code ? ". Código de recomendación: " + code : ""),
  )
const fer =
  "https://wa.me/5493534117558?text=" + encodeURIComponent("Hola Fer, vi lo del directorio")
const redes = [
  ["Mi Instagram", "https://www.instagram.com/fernandoraspo/"],
  ["Instagram de Nos Quedamos", "https://www.instagram.com/nosquedamos.app/"],
  ["fernandoraspo.com", "https://fernandoraspo.com"],
]
const borde = "rounded-[14px] border border-neutral-900 px-6 py-4 text-center font-bold"
const lleno = borde + " bg-neutral-900 text-white"
const titulo =
  "text-center text-[28px] leading-snug font-bold tracking-tight text-balance md:text-[34px]"
const parrafo = "mx-auto max-w-2xl text-center text-lg leading-relaxed text-neutral-700"

const pasos = [
  [
    "01",
    "Publicás tu alojamiento",
    "Cargás tus fotos, ubicación, servicios, capacidad y precios. Revisamos tu aviso y lo incorporamos al directorio.",
    "📝",
  ],
  [
    "02",
    "Los viajeros te descubren",
    "Cuando alguien busca dónde hospedarse en tu zona, puede encontrar tu publicación, conocer tu propuesta y ver tus fotos.",
    "🔎",
  ],
  [
    "03",
    "Recibís consultas en tu WhatsApp",
    "Los interesados se comunican directamente con vos. Coordinás la estadía, acordás el precio y gestionás la reserva a tu manera.",
    "💬",
  ],
]
const recibis = [
  [
    "Mayor visibilidad",
    "Una nueva oportunidad para que viajeros interesados en tu destino descubran tu alojamiento.",
  ],
  [
    "Tu propia página",
    "Un espacio con tus fotos, información y datos de contacto que podés compartir en Instagram, Facebook y WhatsApp.",
  ],
  ["Consultas directas", "Los viajeros interesados te escriben directamente a tu WhatsApp."],
]
const sistema = [
  "Recibir reservas online las 24 horas.",
  "Mostrar disponibilidad y precios automáticamente.",
  "Gestionar tu calendario desde un solo lugar.",
  "Recibir señas online.",
  "Reducir tareas repetitivas.",
  "Potenciar tus reservas directas.",
  "Tener más tiempo libre y tranquilidad.",
]
const dudas = [
  [
    "¿Realmente es gratis?",
    "Sí. Publicar tu alojamiento en el directorio es completamente gratuito y seguirá siéndolo.",
  ],
  [
    "¿Me cobran alguna comisión por las reservas?",
    "No. Los viajeros se comunican directamente con vos y Nos Quedamos no cobra comisiones por esas reservas.",
  ],
  [
    "¿Tengo que contratar el sistema de reservas simple?",
    "No. Es una herramienta adicional y completamente opcional. Podés utilizar únicamente el directorio gratuito.",
  ],
  [
    "¿Puedo publicar si ya estoy en Booking o Airbnb?",
    "¡Por supuesto! Podés seguir utilizando todas tus plataformas actuales y sumar Nos Quedamos como un nuevo canal de contacto directo.",
  ],
  [
    "¿Cuánto tiempo me lleva publicar?",
    "Aproximadamente dos minutos. Solo tenés que responder ocho preguntas y cargar la información de tu alojamiento.",
  ],
  [
    "¿Me garantizan reservas?",
    "Lo que te damos es un nuevo espacio para que más viajeros te descubran y te contacten.",
  ],
  [
    "¿Y si necesito ayuda para publicar?",
    "Escribinos por WhatsApp. Te acompañamos durante el proceso.",
  ],
]

function Plegable({
  pregunta,
  abierto = false,
  children,
}: {
  pregunta: string
  abierto?: boolean
  children: ReactNode
}) {
  return (
    <details open={abierto} className="border-b border-neutral-200 py-3.5">
      <summary className="cursor-pointer text-[17px] font-bold">{pregunta}</summary>
      <div className="mt-2.5 space-y-4 leading-relaxed">{children}</div>
    </details>
  )
}

// Dibujo, no una foto: el aviso del ejemplo no es un alojamiento real.
function Ejemplo() {
  return (
    <figure className="w-full max-w-md justify-self-center md:justify-self-end">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-lg">
        <svg
          viewBox="0 0 320 180"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="block h-40 w-full md:h-44"
        >
          <rect width="320" height="180" fill="#cfeef6" />
          <circle cx="260" cy="40" r="20" fill="#ffd873" />
          <path d="M0 130L70 60L130 120L200 55L320 135V180H0Z" fill="#8fbf9f" />
          <rect y="140" width="320" height="40" fill="#6da57f" />
          <path d="M110 105L160 65L210 105Z" fill="#8a4b32" />
          <path d="M122 105h76v50h-76z" fill="#c98a5a" />
          <path d="M151 125h20v30h-20z" fill="#5c3524" />
          <path d="M130 115h14v14h-14zM177 115h14v14h-14z" fill="#fff3c4" />
        </svg>
        <div className="flex flex-col items-start gap-1.5 p-4 text-sm">
          <b className="rounded-full bg-cyan-50 px-2.5 py-1 text-xs">Consultá al dueño</b>
          <b className="text-xl">Cabañas Los Talas</b>
          <span>Agua de Oro, Córdoba · Hasta 4 personas</span>
          <span>
            Desde <b>$60.000</b> por noche
          </span>
        </div>
      </div>
      <div className="relative -mt-1 ml-8 rounded-2xl bg-[#dcf3d8] px-3.5 py-3 text-sm shadow-lg">
        <p className="text-xs font-bold text-[#1f7a4d]">Te llega a tu WhatsApp</p>
        Hola! Vi Cabañas Los Talas. ¿Tienen lugar del 10 al 15 de enero para 4?
      </div>
      <figcaption className="mt-2.5 text-center text-xs text-neutral-500">
        Ejemplo ilustrativo
      </figcaption>
    </figure>
  )
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>
}) {
  // En la primera visita el código todavía no está en la cookie.
  const candidates = [
    (await cookies()).get("nq_ref")?.value,
    String((await searchParams).ref ?? "")
      .trim()
      .toUpperCase(),
  ]
  let code = ""
  for (const candidate of candidates) {
    if (
      !code &&
      candidate &&
      /^[A-Z0-9_-]{3,40}$/.test(candidate) &&
      (await rpc<boolean>("referral_available", { candidate }).catch(() => false))
    )
      code = candidate
  }
  const whatsapp = asistente(code)
  // Sólo los que usan el sistema de reservas: los avisos gratis no van en este carrusel.
  const directorio = await listings(directoryFilters({})).catch(() => null)
  const clientes = (directorio?.items ?? [])
    .filter((p) => !p.free)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      photo: p.photo || "/sierras.svg",
      place: [p.locality, p.province].filter(Boolean).join(", "),
    }))
  return (
    <main
      style={landingTheme}
      className="mx-auto max-w-6xl space-y-16 px-6 py-8 md:space-y-24"
    >
      <div className="space-y-6">
        <Link href="/alojamientos">← Alojamientos</Link>
        {code && (
          <p className="rounded-xl bg-cyan-50 px-4 py-3 text-center text-sm font-medium text-cyan-950">
            Llegaste recomendado · código <b>{code}</b>
          </p>
        )}
        <div className="grid items-center gap-10 md:grid-cols-[1.35fr_1fr]">
          <div className="space-y-5">
            <p className="text-[15px] font-bold">Nos Quedamos · Directorio de alojamientos</p>
            <div className="flex items-center gap-3">
              <Image
                unoptimized
                src="/equipo/fer-cara.jpg"
                alt="Fernando Raspo"
                width={64}
                height={64}
                className="size-16 shrink-0 rounded-full object-cover"
              />
              <div className="min-w-0">
                <p className="leading-snug">
                  <b>Ing. Fernando Raspo</b>
                  <span className="block text-sm text-neutral-600">
                    Creador de Nos Quedamos · Villa María, Córdoba
                  </span>
                </p>
              </div>
            </div>
            <ul className="flex flex-wrap gap-x-3 text-sm">
              {redes.map(([nombre, url]) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block py-1 underline"
                  >
                    {nombre}
                  </a>
                </li>
              ))}
            </ul>
            <h1 className="text-[33px] leading-[1.1] font-bold tracking-tight md:text-[50px]">
              Publicá tu alojamiento gratis y recibí consultas directas por WhatsApp.
            </h1>
            <p className="text-lg text-neutral-600 md:text-xl">
              Queremos que más viajeros descubran tu alojamiento, conozcan lo que ofrecés y
              puedan reservar directamente con vos.
            </p>
            <p className="text-lg font-bold">
              Sin intermediarios. Sin comisiones. Gratis para siempre.
            </p>
            <div className="flex flex-col gap-2 sm:items-start">
              <a href="#cargar" className={lleno}>
                Publicar mi alojamiento gratis
              </a>
              <p className="px-2 text-center text-sm text-neutral-500">
                8 preguntas · Solo 2 minutos
              </p>
              <a href={whatsapp} className={borde}>
                Prefiero hacerlo por WhatsApp
              </a>
            </div>
          </div>
          <Ejemplo />
        </div>
      </div>

      <section className="space-y-4">
        <h2 className={titulo}>
          Hay personas buscando un lugar como el tuyo. Ayudalas a encontrarte.
        </h2>
        <p className={parrafo}>
          Quizás tenés una hermosa cabaña en las sierras, un departamento frente al mar o un
          pequeño complejo al que le dedicás gran parte de tu vida.
        </p>
        <p className={parrafo}>
          Sabemos cuánto trabajo hay detrás de cada alojamiento. Y también sabemos lo
          importante que es que más personas puedan conocerlo.
        </p>
        <p className={parrafo}>Por eso creamos el directorio de Nos Quedamos.</p>
        <p className={parrafo}>
          Un espacio donde los viajeros pueden descubrir alojamientos de toda la Argentina y
          comunicarse directamente con sus propietarios.
        </p>
        <p className="pt-2 text-center text-[22px] font-bold">
          Vos ponés el lugar. Nosotros te ayudamos a mostrarlo.
        </p>
      </section>

      <section className="space-y-6">
        <h2 className={titulo}>Así de simple funciona</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {pasos.map(([numero, nombre, texto, dibujo]) => (
            <li key={numero} className="flex flex-col gap-2.5 rounded-2xl bg-neutral-100 p-5">
              <b className="flex size-10 items-center justify-center rounded-full bg-neutral-900 text-white">
                {numero}
              </b>
              <h3 className="text-[19px] font-bold">{nombre}</h3>
              <p className="text-[15px] text-neutral-600">{texto}</p>
              <span aria-hidden="true" className="mt-auto pt-2 text-center text-[44px]">
                {dibujo}
              </span>
            </li>
          ))}
        </ol>
        <p className="text-center text-lg font-bold">
          La relación con tus huéspedes es tuya. El ingreso por la reserva también.
        </p>
        <div className="flex justify-center">
          <a href="#cargar" className={lleno}>
            Quiero publicar mi alojamiento
          </a>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className={titulo}>¿Qué recibís al sumarte?</h2>
        <ul className="flex flex-wrap justify-center gap-3.5">
          {recibis.map(([nombre, texto]) => (
            <li
              key={nombre}
              className="w-full rounded-2xl border border-neutral-200 p-5 sm:w-[calc(50%-0.5rem)] lg:w-[calc(33.333%-0.6rem)]"
            >
              <h3 className="mb-1.5 text-lg font-bold">{nombre}</h3>
              <p className="text-[15px] text-neutral-600">{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-5 rounded-[24px] bg-cyan-50 px-6 py-8 md:px-12 md:py-12">
        <h2 className={titulo}>Seguramente te estés preguntando… ¿dónde está el negocio?</h2>
        <p className={parrafo}>
          <b>Y me parece una excelente pregunta.</b> Quiero ser completamente transparente con
          vos.
        </p>
        <p className={parrafo}>
          Además del directorio gratuito, desarrollé un sistema de reservas simple, online,
          pensado especialmente para propietarios de alojamientos.
        </p>
        <p className={parrafo}>
          Mi intención es que primero puedas conocer lo que hacemos, aprovechar una herramienta
          gratuita y comprobar por vos mismo si te resulta útil.
        </p>
        <p className={parrafo}>
          Si en algún momento empezás a recibir tantas consultas que responderlas, organizar
          las fechas y gestionar las reservas te consume demasiado tiempo, tengo una solución
          para ofrecerte.
        </p>
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-6">
          <p className="mb-3 font-bold">Un sistema que te permite:</p>
          <ul className="space-y-2">
            {sistema.map((t) => (
              <li key={t} className="flex gap-2.5">
                <span aria-hidden="true">✓</span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className={parrafo}>
          Podés probarlo durante <b>15 días gratis</b> y, si te resulta útil, contratarlo{" "}
          <b>desde $49.000 mensuales</b>.
        </p>
        <div className="space-y-2 pt-2">
          <h3 className="text-center text-xl font-bold">¿Y si nunca necesitás el sistema?</h3>
          <p className={parrafo}>
            Perfecto. Tu alojamiento seguirá publicado gratuitamente en nuestro directorio.
          </p>
          <p className={parrafo}>Queremos que nos elijas por lo que te aportamos.</p>
        </div>
        <div className="flex justify-center">
          <Link href="/" className={borde + " bg-white"}>
            Conocer el sistema de reservas simple
          </Link>
        </div>
      </section>

      {clientes.length > 0 && (
        <section className="space-y-4">
          <h2 className={titulo}>Alojamientos que ya confían en Nos Quedamos</h2>
          <p className={parrafo}>
            Conocé algunos de los emprendimientos que ya utilizan nuestro sistema de reservas
            simple, online.
          </p>
          <Clientes items={clientes} />
        </section>
      )}

      <section className="mx-auto max-w-2xl space-y-4 text-lg leading-relaxed">
        <h2 className={titulo}>Hola, soy Fer 👋</h2>
        <Fotos />
        <p>
          Soy Fernando Raspo, ingeniero electrónico, emprendedor y creador de Nos Quedamos.
          Vivo en Villa María, Córdoba.
        </p>
        <p>Me apasiona crear tecnología que le haga la vida más fácil a las personas.</p>
        <p>
          Detrás de cada alojamiento veo mucho más que un negocio. Veo familias, sueños, años
          de trabajo, inversiones y personas que desean prosperar haciendo lo que aman.
        </p>
        <p>
          Y también veo viajeros que están buscando ese lugar especial donde descansar,
          compartir y crear recuerdos inolvidables.
        </p>
        <p>
          De ahí nace Nos Quedamos. <b>Quiero construir un puente entre ambos.</b>
        </p>
        <p>
          Quiero que puedas recibir más huéspedes, mejorar tus ingresos, organizar tu negocio
          con mayor tranquilidad y disponer de más tiempo para disfrutar de tu vida.
        </p>
        <p>Y quiero que quienes viajan puedan encontrar el lugar ideal para sus vacaciones.</p>
        <blockquote className="my-8 rounded-[24px] bg-neutral-900 px-7 py-10 text-center text-white">
          <span
            aria-hidden="true"
            className="block font-serif text-6xl leading-none text-cyan-200"
          >
            “
          </span>
          <p className="font-serif text-[27px] leading-snug italic text-balance md:text-[36px]">
            Creo profundamente que una de las maneras más hermosas de prosperar es ayudando a
            otros a prosperar.
          </p>
        </blockquote>
        <p>
          Si a vos te va bien y mi trabajo contribuye a que eso suceda, entonces este proyecto
          está cumpliendo su propósito.
        </p>
        <p>Gracias por permitirme ser parte de tu crecimiento.</p>
        <p>
          <b>Fer.</b>
          <br />
          <span className="text-base text-neutral-600">Fundador de Nos Quedamos.</span>
        </p>
        <div className="flex justify-center">
          <a href={fer} className={borde}>
            Quiero hablar con Fer
          </a>
        </div>
      </section>

      <section className="mx-auto max-w-2xl">
        <h2 className={titulo + " mb-3"}>Preguntas frecuentes</h2>
        {dudas.map(([pregunta, respuesta]) => (
          <Plegable key={pregunta} pregunta={pregunta}>
            <p>{respuesta}</p>
          </Plegable>
        ))}
      </section>

      <section className="space-y-4 rounded-[24px] bg-cyan-50 px-6 py-10 text-center">
        <h2 className={titulo}>
          Tu próximo huésped podría estar buscando un lugar como el tuyo.
        </h2>
        <p className={parrafo}>Dale la oportunidad de encontrarte.</p>
        <p className={parrafo}>
          Sumate a una comunidad de alojamientos que busca crecer, conectar con más viajeros y
          potenciar las reservas directas.
        </p>
        <p className="text-xl font-bold">Publicá hoy. Gratis para siempre.</p>
        <div className="flex justify-center">
          <a href="#cargar" className={lleno}>
            Publicar mi alojamiento
          </a>
        </div>
        <p className="pt-3 font-bold">¿Preferís que te ayudemos?</p>
        <div className="flex justify-center">
          <a href={whatsapp} className={borde + " bg-white"}>
            Escribinos por WhatsApp
          </a>
        </div>
      </section>

      <section id="cargar" className="mx-auto max-w-xl scroll-mt-6 space-y-5">
        <h2 className={titulo}>Sumá tu alojamiento</h2>
        {enabled ? <Editor /> : <p>Avisos en pausa.</p>}
      </section>

      <footer className="space-y-1 border-t pt-8 pb-4 text-center">
        <p className="text-xl font-bold">Nos Quedamos</p>
        <p className="font-bold">Que lleguen las consultas, no el caos.</p>
        <p className="text-neutral-600">
          Más reservas directas. Más tranquilidad. Más tiempo para vos.
        </p>
      </footer>
    </main>
  )
}
