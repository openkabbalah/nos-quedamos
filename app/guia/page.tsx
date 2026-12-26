import type { Metadata } from "next"
import {
  ArrowDown,
  Camera,
  Clock3,
  Info,
  Lightbulb,
  Link2,
  MessageCircle,
  MessageSquareText,
  Smartphone,
} from "lucide-react"
import { guias, linkEjemplo, mensajeSugerido } from "@/content/guia.json"
import {
  JsonLd,
  SiteHeader,
  SiteFooter,
  contact,
  display,
  landingTheme,
  site,
  trialText,
  breadcrumbJsonLd,
  webPageJsonLd,
} from "@/components/landing/site"
import { CopiarMensaje } from "./copiar"

// El contacto de la plataforma se configura en el entorno del Worker.
export const dynamic = "force-dynamic"
const title = "Cómo compartir tu link de reservas en Instagram y WhatsApp e instalar la app"
const description =
  "Aprendé a compartir tu link de reservas en Instagram y WhatsApp Business, instalar la app en Android y activar los avisos de nuevas reservas."
const path = "/guia"
export const metadata: Metadata = {
  title: title + " | Nos Quedamos",
  description,
  metadataBase: new URL(site),
  alternates: { canonical: path },
  robots: { index: true, follow: true },
  openGraph: { title, description, url: site + path, type: "article", locale: "es_AR" },
}

type Guia = (typeof guias)[number]
function howTo(g: Guia) {
  const url = site + path + "#" + g.id
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: g.titulo,
    description: g.resumen,
    url,
    totalTime: "PT" + parseInt(g.tiempo, 10) + "M",
    step: g.pasos.map((p, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      url: url + "-" + (i + 1),
      text: "copiar" in p && p.copiar ? p.texto + "\n" + mensajeSugerido : p.texto,
      image: site + "/guia/" + p.imagen,
    })),
  }
}

function Pasos({ guia: g }: { guia: Guia }) {
  const columnas =
    g.pasos.length === 5
      ? "lg:grid-cols-5"
      : g.pasos.length === 4
        ? "lg:grid-cols-4"
        : "lg:grid-cols-3"
  return (
    <section id={g.id} className="scroll-mt-20 border-t border-black/10 py-12 sm:py-16">
      <JsonLd data={howTo(g)} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h2 style={display} className="text-3xl text-[#0B2A33] sm:text-4xl">
          {g.titulo}
        </h2>
        <span className="inline-flex items-center gap-2 rounded-full bg-[#E6FBFE] px-3 py-1.5 text-sm font-semibold text-[#075E6E]">
          <Clock3 size={16} />
          {g.tiempo}
        </span>
      </div>
      <p className="mt-3 text-lg text-[#47606A]">{g.resumen}</p>
      {g.requisito && (
        <aside className="mt-5 flex items-start gap-3 rounded-xl border-l-4 border-primary bg-[#E6FBFE] p-4 text-[#0B2A33]">
          <Info className="shrink-0" size={21} />
          {g.requisito}
        </aside>
      )}
      <ol className={"mt-9 grid gap-x-5 gap-y-10 sm:grid-cols-2 " + columnas}>
        {g.pasos.map((p, i) => (
          <li key={p.imagen} id={g.id + "-" + (i + 1)} className="min-w-0 scroll-mt-24">
            <div className="relative mx-auto max-w-[220px]">
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 grid size-10 place-items-center rounded-full bg-primary text-lg font-bold text-[#0B2A33] ring-4 ring-white"
              >
                {i + 1}
              </span>
              <picture>
                <source
                  media="(prefers-reduced-motion: reduce)"
                  srcSet={"/guia/estatica/" + p.imagen}
                />
                <img
                  src={"/guia/" + p.imagen}
                  alt={p.texto}
                  width={300}
                  height={460}
                  loading="lazy"
                  className="block h-auto w-full"
                />
              </picture>
            </div>
            <p className="mx-auto mt-4 max-w-xs text-center text-lg leading-snug font-semibold">
              {p.texto}
            </p>
            {"copiar" in p && p.copiar && <CopiarMensaje mensaje={mensajeSugerido} />}
          </li>
        ))}
      </ol>
      <p className="mt-8 flex items-start gap-2 text-[#47606A]">
        <Lightbulb size={20} className="shrink-0 text-[#087489]" />
        {g.nota}
      </p>
    </section>
  )
}

export default function GuiaPage() {
  const icons = [Camera, MessageCircle, MessageSquareText, Smartphone]
  return (
    <div style={landingTheme} className="nq-pagina bg-white text-[#0B2A33]">
      <JsonLd data={webPageJsonLd(path, title, description)} />
      <JsonLd data={breadcrumbJsonLd(path, "Guía")} />
      <SiteHeader
        cta={contact(trialText)}
        nav={[
          ["/#como", "Cómo funciona"],
          ["/#planes", "Planes"],
          ["/#preguntas", "Preguntas"],
        ]}
      />
      <main className="mx-auto max-w-6xl px-5">
        <div className="py-12 sm:py-16">
          <h1
            style={display}
            className="mx-auto max-w-4xl text-center text-4xl leading-[1.08] text-balance sm:text-6xl"
          >
            {title}
          </h1>
          <p className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm text-[#47606A]">
            <Link2 size={18} className="text-[#087489]" />
            Ejemplo de link <strong>{linkEjemplo}</strong>
          </p>
          <nav aria-label="Guías" className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {guias.map((g, i) => {
              const Icon = icons[i] ?? Link2
              return (
                <a
                  key={g.id}
                  href={"#" + g.id}
                  className="group flex items-center gap-4 rounded-2xl bg-[#0B2A33] p-5 text-white hover:bg-[#103E4B] md:flex-col md:items-start md:p-6"
                >
                  <Icon className="shrink-0 text-[#22D3EE]" size={30} />
                  <span className="flex-1 text-xl leading-tight font-semibold">
                    {g.titulo}
                  </span>
                  <span className="flex items-center justify-between text-sm md:w-full">
                    <span className="hidden md:block">{g.tiempo}</span>
                    <ArrowDown
                      className="rounded-full bg-primary p-1.5 text-[#0B2A33] motion-safe:transition-transform motion-safe:group-hover:translate-y-1"
                      size={32}
                    />
                  </span>
                </a>
              )
            })}
          </nav>
        </div>
        {guias.map((g) => (
          <Pasos key={g.id} guia={g} />
        ))}
        <div className="mb-16 rounded-3xl bg-[#0B2A33] px-5 py-10 text-center">
          <a
            data-meta-lead="Guía - WhatsApp"
            href={contact(
              "Hola, necesito ayuda para poner mi link de reservas en Instagram y WhatsApp.",
            )}
            className="inline-flex items-center gap-3 rounded-full bg-primary px-6 py-4 font-bold text-[#0B2A33]"
          >
            <MessageCircle className="shrink-0" />
            ¿Necesitás ayuda? Escribinos por WhatsApp
          </a>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
