/* eslint-disable @next/next/no-img-element */
import Link from "next/link"
import type { ReactNode } from "react"
import { landingTheme } from "@/components/landing/site"
import Editor from "../editor"
import { enabled } from "../server"
import { Fotos } from "./fotos"

export const dynamic = "force-dynamic"
export const metadata = { title: "Publicá gratis tu alojamiento | Nos Quedamos" }

const asistente =
  "https://wa.me/5493534139487?text=" +
  encodeURIComponent("Quiero publicar mi alojamiento gratis")
const fer =
  "https://wa.me/5493534117558?text=" + encodeURIComponent("Hola Fer, vi lo del directorio")
const boton = "block rounded-xl border border-neutral-900 p-3 text-center font-bold"
const lleno = "block rounded-xl bg-neutral-900 p-4 text-center font-bold text-white"
const titulo = "text-[22px] leading-snug font-bold"

function Duda({ pregunta, children }: { pregunta: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="mb-1.5 text-lg font-bold">{pregunta}</h3>
      <p>{children}</p>
    </div>
  )
}

function Globo({ mio = false, children }: { mio?: boolean; children: ReactNode }) {
  return (
    <p
      className={
        "max-w-[85%] rounded-xl px-3 py-2.5 " +
        (mio ? "self-end bg-[#dcf3d8]" : "self-start bg-white")
      }
    >
      {children}
    </p>
  )
}

export default function Page() {
  return (
    <main
      style={landingTheme}
      className="mx-auto max-w-6xl space-y-16 px-6 py-8 md:space-y-24"
    >
      <div className="space-y-6">
        <Link href="/alojamientos">← Alojamientos</Link>
        <div className="grid items-center gap-8 md:grid-cols-[1.2fr_1fr] md:gap-14">
          <div className="space-y-5">
            <h1 className="text-[34px] leading-[1.12] font-bold tracking-tight md:text-5xl">
              Publicá gratis tu alojamiento y recibí consultas por WhatsApp
            </h1>
            <p className="text-lg text-neutral-600 md:text-xl">
              Sumá tus cabañas, departamentos o hostel al directorio de Nos Quedamos. Los
              viajeros te escriben directo a vos, sin comisión.
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <a href="#cargar" className={lleno}>
                Empezar
              </a>
              <a href={asistente} className={boton + " content-center"}>
                Cargar por WhatsApp
              </a>
            </div>
          </div>
          <img
            src="/equipo/fer.jpg"
            alt="Fernando sonriendo, con los brazos cruzados"
            className="aspect-square w-full rounded-2xl object-cover object-[50%_30%] md:aspect-[4/5] md:max-w-sm md:justify-self-end"
          />
        </div>
      </div>

      <div className="grid gap-7 md:grid-cols-2 md:gap-14">
        <div className="space-y-7 leading-relaxed">
          <div className="space-y-3">
            <h2 className={titulo}>
              Seguramente te estás preguntando quién es este y por qué hace esto. Dejame que te
              cuente.
            </h2>
            <p>
              Soy Fernando, soy ingeniero y vivo en Villa María. Armé Nos Quedamos, un sistema
              de reservas simple para alojamientos.
            </p>
          </div>
          <Duda pregunta="¿Y cuál es la trampa?">
            No hay trampa, pero sí tengo un interés y prefiero contártelo de entrada.{" "}
            <b>Hoy no te quiero vender nada. Primero quiero darte algo que te sirva.</b> Si te
            empiezan a llegar más consultas, en algún momento contestarlas una por una te va a
            comer el día. Si ves que de verdad te di valor, sé que ahí vas a querer mis
            servicios. Yo creé un sistema de reservas simple, de gestión completa, para que
            puedas automatizar tu negocio, incrementar las reservas automáticas, tener paz
            mental y <b>no pagarle comisiones a las grandes plataformas</b>. De esta manera{" "}
            <b>ganás más con reservas directas</b> y tenés más tranquilidad, estabilidad y
            previsibilidad para tu negocio. Y si no, seguís en el <b>directorio gratuito</b>{" "}
            igual. Como verás, <b>no hay nada que perder</b>.
          </Duda>
        </div>
        <div className="space-y-7 leading-relaxed">
          <Duda pregunta="¿Va a ser gratis siempre?">
            <b>Sí, va a ser gratis para siempre.</b>
          </Duda>
          <Duda pregunta="¿Me sacan comisión?">
            <b>No.</b> El viajero te escribe a vos y arreglan entre ustedes.
          </Duda>
          <Duda pregunta="¿Qué datos me piden?">
            <b>No te pedimos ni tarjeta ni ningún dato raro.</b>
          </Duda>
          <Duda pregunta="Ya estoy en Booking o en Airbnb.">
            Buenísimo, seguí ahí. Esto es para sumar.
          </Duda>
          <Duda pregunta="No tengo tiempo.">
            Te entiendo. Son unos minutos, desde acá o por WhatsApp.
          </Duda>
          <Duda pregunta="¿Y ya funciona?">
            Recién arrancamos, así que no te voy a prometer un montón de reservas mañana.
            Cuantos más seamos, más viajeros vamos a poder atraer.
          </Duda>
        </div>
      </div>

      <div className="grid gap-12 md:grid-cols-2 md:gap-14">
        <div className="space-y-3">
          <h2 className={titulo}>Lo que estoy armando</h2>
          <p className="leading-relaxed">
            La idea es que los viajeros puedan preguntar por WhatsApp y el asistente les
            sugiera alojamientos como el tuyo. Sería algo así:
          </p>
          <div className="flex flex-col gap-2.5 rounded-2xl bg-neutral-100 p-4 text-[15px]">
            <p className="text-[13px] text-neutral-600">
              Ejemplo inventado. Todavía no está funcionando.
            </p>
            <Globo mio>Hola! Busco algo en Agua de Oro para 4 personas</Globo>
            <Globo>
              ¡Hola! Mirá esta opción: <b>Cabañas Los Talas</b>, para 4 personas, con pileta.
              ¿Te paso el contacto del dueño así arreglan directo?
            </Globo>
            <Globo mio>Dale, pasame</Globo>
            <Globo>Listo. Escribile y contale las fechas que querés.</Globo>
          </div>
        </div>

        <div className="min-w-0 space-y-3.5">
          <h2 className={titulo}>Para que me conozcas un poco</h2>
          <Fotos />
          <p className="pt-2 leading-relaxed">
            Soy ingeniero electrónico, me recibí en la UTN de Villa María, Córdoba. Tengo 39
            años y me apasiona la tecnología. <b>Mi intención es hacer que prosperes</b>,
            porque creo firmemente que haciendo prosperar a otros es el camino del crecimiento
            propio. Si pensás parecido, esto va a ser beneficioso para los dos y para todos los
            que se sumen.
          </p>
        </div>
      </div>

      <div className="grid gap-12 border-t pt-10 md:grid-cols-2 md:gap-14">
        <div className="space-y-3">
          <p className="text-lg">
            Si querés, cargalo vos o que te ayude el asistente. Y si preferís hablar conmigo,
            escribime.
          </p>
          <a href={asistente} className={boton}>
            Cargar con el asistente
            <span className="block text-sm font-normal text-neutral-600">
              WhatsApp 353 413-9487
            </span>
          </a>
          <a href={fer} className={boton}>
            Hablar conmigo
            <span className="block text-sm font-normal text-neutral-600">
              WhatsApp 353 411-7558
            </span>
          </a>
          <p className="pt-2 font-bold">Fer</p>
        </div>

        <section id="cargar" className="min-w-0 scroll-mt-6">
          <h2 className="mb-2 text-2xl font-bold">Cargá tu alojamiento</h2>
          <p className="mb-6">
            Los huéspedes te consultan por WhatsApp. Revisamos cada aviso antes de publicarlo y
            después de cada cambio.
          </p>
          {enabled ? <Editor /> : <p>Avisos en pausa.</p>}
        </section>
      </div>
    </main>
  )
}
