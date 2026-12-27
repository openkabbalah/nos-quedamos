import Link from "next/link"
import type { ReactNode } from "react"
import { landingTheme } from "@/components/landing/site"
import { directoryFilters } from "@/lib/directory"
import Editor from "../editor"
import { listings } from "../listings"
import { enabled } from "../server"
import { Clientes } from "./clientes"
import { Fotos } from "./fotos"

export const dynamic = "force-dynamic"
export const metadata = { title: "Publicá gratis tu alojamiento | Nos Quedamos" }

const asistente =
  "https://wa.me/5493534139487?text=" +
  encodeURIComponent("Quiero publicar mi alojamiento gratis")
const fer =
  "https://wa.me/5493534117558?text=" + encodeURIComponent("Hola Fer, vi lo del directorio")
const borde = "rounded-[14px] border border-neutral-900 px-6 py-4 text-center font-bold"
const lleno = borde + " bg-neutral-900 text-white"
const titulo = "text-center text-[28px] leading-snug font-bold tracking-tight"

const pasos = [
  ["Cargás tu aviso", "Fotos, lugar, capacidad y precio. Son 8 preguntas.", "📝"],
  ["El viajero te encuentra", "Busca dónde quedarse y ve tu alojamiento.", "🔎"],
  ["Te escribe a tu WhatsApp", "Arreglan entre ustedes. Sin intermediarios.", "💬"],
]
const ofrecemos = [
  ["Que te encuentren", "Tu alojamiento a la vista de más viajeros."],
  ["Tu propio link", "Una página de tu alojamiento para compartir."],
  ["Sin comisión", "El viajero te contacta directo a vos."],
  ["Tu aviso, gratis para siempre", "Publicarlo en el directorio no tiene costo."],
]

function Botones() {
  return (
    <>
      <a href="#cargar" className={lleno}>
        Sumar mi alojamiento gratis
      </a>
      <a href={asistente} className={borde}>
        Prefiero por WhatsApp
      </a>
    </>
  )
}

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

export default async function Page() {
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
      className="mx-auto max-w-6xl space-y-14 px-6 py-8 md:space-y-20"
    >
      <div className="space-y-6">
        <Link href="/alojamientos">← Alojamientos</Link>
        <div className="grid items-center gap-10 md:grid-cols-[1.35fr_1fr]">
          <div className="space-y-5">
            <p className="text-[15px] font-bold">Nos Quedamos · Directorio de alojamientos</p>
            <h1 className="text-[33px] leading-[1.1] font-bold tracking-tight md:text-[52px]">
              Que los viajeros encuentren tu alojamiento y te escriban directo
            </h1>
            <p className="text-lg text-neutral-600 md:text-xl">
              Sumá tu aviso gratis a nuestro directorio de alojamientos.
            </p>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
              <Botones />
            </div>
          </div>
          <Ejemplo />
        </div>
      </div>

      <section className="space-y-5">
        <h2 className={titulo}>¿Qué es un directorio?</h2>
        <p className="mx-auto max-w-2xl text-center text-lg">
          Es una página con avisos de alojamientos. El viajero entra, mira las opciones por
          zona y le escribe al dueño.
        </p>
        <ol className="grid gap-4 md:grid-cols-3">
          {pasos.map(([nombre, texto, dibujo], i) => (
            <li key={nombre} className="flex flex-col gap-2.5 rounded-2xl bg-neutral-100 p-5">
              <b className="flex size-9 items-center justify-center rounded-full bg-neutral-900 text-white">
                {i + 1}
              </b>
              <h3 className="text-[19px] font-bold">{nombre}</h3>
              <p className="text-[15px] text-neutral-600">{texto}</p>
              <span aria-hidden="true" className="mt-auto pt-2 text-center text-[44px]">
                {dibujo}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="space-y-5">
        <h2 className={titulo}>¿Qué te ofrecemos?</h2>
        <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {ofrecemos.map(([nombre, texto]) => (
            <li key={nombre} className="rounded-2xl border border-neutral-200 p-4.5">
              <h3 className="mb-1.5 text-lg font-bold">{nombre}</h3>
              <p className="text-[15px] text-neutral-600">{texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2.5 rounded-[20px] bg-cyan-50 p-6 text-center md:p-8">
        <h2 className="text-[22px] font-bold">¿Y después?</h2>
        <p className="mx-auto max-w-2xl text-[17px] leading-relaxed">
          <b>Tu aviso en el directorio es gratis para siempre.</b>
        </p>
        <p className="mx-auto max-w-2xl text-[17px] leading-relaxed">
          Aparte tengo un sistema de reservas simple, que es <b>pago y opcional</b>, para
          cuando quieras automatizar tus consultas. Lo probás 15 días gratis y después sale
          desde $49.000 por mes. Si no lo querés, tu aviso sigue igual.
        </p>
        {clientes.length > 0 && (
          <div className="space-y-3 pt-4">
            <h3 className="text-lg font-bold">Ya usan el sistema de reservas simple</h3>
            <Clientes items={clientes} />
          </div>
        )}
      </section>

      <div className="grid gap-10 md:grid-cols-2">
        <section className="min-w-0 space-y-3.5">
          <h2 className="text-[22px] font-bold">¿Quién está detrás?</h2>
          <p>
            Soy Fernando, ingeniero electrónico de Villa María.{" "}
            <b>Mi intención es hacer que prosperes.</b>
          </p>
          <Fotos />
          <Plegable pregunta="Mi historia" abierto>
            <p>
              Soy Fernando, soy ingeniero y vivo en Villa María. Armé Nos Quedamos, un sistema
              de reservas simple para alojamientos.
            </p>
            <p>
              No hay trampa.{" "}
              <b>Hoy no te quiero vender nada. Primero quiero darte algo que te sirva.</b> Si
              te empiezan a llegar más consultas, en algún momento contestarlas una por una te
              va a comer el día. Si ves que de verdad te di valor, sé que ahí vas a querer mis
              servicios. Yo creé un sistema de reservas simple, de gestión completa, para que
              puedas automatizar tu negocio, incrementar las reservas automáticas, tener paz
              mental y <b>no pagarle comisiones a las grandes plataformas</b>. De esta manera{" "}
              <b>ganás más con reservas directas</b> y tenés más tranquilidad, estabilidad y
              previsibilidad para tu negocio. Y si no, seguís en el <b>directorio gratuito</b>{" "}
              igual. Como verás, <b>no hay nada que perder</b>.
            </p>
            <p>
              Soy ingeniero electrónico, me recibí en la UTN de Villa María, Córdoba. Tengo 39
              años y me apasiona la tecnología. <b>Mi intención es hacer que prosperes</b>,
              porque creo firmemente que haciendo prosperar a otros es el camino del
              crecimiento propio. Si pensás parecido, esto va a ser beneficioso para los dos y
              para todos los que se sumen.
            </p>
          </Plegable>
        </section>
        <section>
          <h2 className="text-[22px] font-bold">Dudas</h2>
          <Plegable pregunta="¿Me sacan comisión?">
            <p>
              <b>No.</b> El viajero te escribe a vos y arreglan entre ustedes.
            </p>
          </Plegable>
          <Plegable pregunta="Ya estoy en Booking o en Airbnb.">
            <p>Buenísimo, seguí ahí. Esto es para sumar.</p>
          </Plegable>
          <Plegable pregunta="No tengo tiempo.">
            <p>Te entiendo. Son unos minutos, desde acá o por WhatsApp.</p>
          </Plegable>
          <Plegable pregunta="¿Y ya funciona?">
            <p>
              Recién arrancamos, así que no te voy a prometer un montón de reservas mañana.
              Cuantos más seamos, más viajeros vamos a poder atraer.
            </p>
          </Plegable>
        </section>
      </div>

      <section id="cargar" className="mx-auto max-w-xl scroll-mt-6 space-y-5 border-t pt-10">
        <h2 className={titulo}>Sumá tu alojamiento</h2>
        <p className="text-center">
          Los huéspedes te consultan por WhatsApp. Revisamos cada aviso antes de publicarlo y
          después de cada cambio.
        </p>
        {enabled ? <Editor /> : <p>Avisos en pausa.</p>}
        <div className="flex flex-col gap-2.5 text-center">
          <a href={asistente} className={borde}>
            Prefiero por WhatsApp
          </a>
          <a href={fer} className="text-[15px] underline">
            ¿Preferís hablar conmigo? Escribime
          </a>
        </div>
      </section>
    </main>
  )
}
