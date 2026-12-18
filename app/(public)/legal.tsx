import Link from "next/link"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Logo } from "@/components/logo"
import { display, landingTheme, site, SiteFooter } from "@/components/landing/site"
import { contactoEmail, contactoWhatsApp } from "@/lib/contacto"

export function legalMeta(path: string, title: string, description: string): Metadata {
  const canonical = site + path
  const name = title + " | Nos Quedamos"
  return {
    title: name,
    description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      title: name,
      description,
      url: canonical,
      siteName: "Nos Quedamos",
      locale: "es_AR",
      type: "website",
    },
  }
}

export function Contacto({ baja = false }: { baja?: boolean }) {
  const text = baja
    ? "Quiero solicitar la eliminación de mis datos personales."
    : "Quiero hacer una consulta sobre Nos Quedamos."
  return (
    <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-cyan-50 p-5">
      <a
        className="rounded-full bg-primary px-5 py-3 text-sm font-semibold !text-[var(--nq-on-primary)] !no-underline"
        href={"https://wa.me/" + contactoWhatsApp + "?text=" + encodeURIComponent(text)}
      >
        Escribir por WhatsApp
      </a>
      <a href={"mailto:" + contactoEmail + "?subject=" + encodeURIComponent(text)}>
        {contactoEmail}
      </a>
    </div>
  )
}

export function Legal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={landingTheme} className="bg-white text-[var(--nq-ink)]">
      <header className="border-b">
        <div className="mx-auto max-w-6xl px-5 py-5">
          <Link
            prefetch={false}
            href="/"
            style={display}
            className="inline-flex items-center gap-2 text-xl"
          >
            <Logo size={30} className="text-[var(--nq-cyan)]" />
            Nos Quedamos
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-5 py-10 [overflow-wrap:anywhere] sm:py-16">
        <span className="mb-5 block h-1.5 w-12 rounded-full bg-primary" />
        <h1 className="text-4xl text-balance sm:text-5xl" style={display}>
          {title}
        </h1>
        <p className="mt-4 mb-8 text-sm text-neutral-600">
          Última actualización · <time dateTime="2026-12-18">18 de diciembre de 2026</time>
        </p>
        <div className="space-y-5 leading-7 text-neutral-800 [&_a]:font-semibold [&_a]:text-cyan-800 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-9 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
