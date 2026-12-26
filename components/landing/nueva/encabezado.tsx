"use client"

import "@fontsource-variable/outfit/index.css"
import "@fontsource/bebas-neue/index.css"
import { useState } from "react"
import { Logo } from "@/components/logo"
import { MarketingExitLink } from "@/components/landing/site"
import { casos, rutaCaso } from "@/content/casos/lista"
import { Menu, type MenuKind } from "./menu"
import textos from "./textos.json"
import "./landing.css"

type Lang = "es" | "en"
type Panel = MenuKind | "casos"

// El mismo encabezado en la portada y en todas las páginas de contenido.
export function Encabezado({
  lang = "es",
  alCambiarIdioma,
  inicio = false,
  whatsapp,
  cta,
  secciones = [],
}: {
  lang?: Lang
  alCambiarIdioma?: () => void
  inicio?: boolean
  whatsapp: string
  cta: { href: string; label: string }
  secciones?: readonly (readonly [string, string])[]
}) {
  const [menu, setMenu] = useState<Panel | null>(null)
  const [movil, setMovil] = useState(false)
  const [grupo, setGrupo] = useState<string | null>(null)
  const t = textos[lang]
  const es = lang === "es"
  // Fuera de la portada, las anclas tienen que volver a ella.
  const a = (h: string) => (!inicio && h.startsWith("#") ? "/" + h : h)
  const tituloCasos = es ? "Casos de éxito" : "Success stories"
  const verTodos = es ? "Ver todos los casos" : "See all stories"

  const grupos = [
    {
      k: "p",
      t: t.navProd,
      items: t.funs.slice(0, 4).map((f) => ({ t: f.t, h: a("#funciones") })),
    },
    {
      k: "q",
      t: t.navPor,
      items: [
        { t: t.datosA + " " + t.datosB, h: a("#linea") },
        { t: t.calA + " " + t.calB, h: a("#calculadora") },
        { t: es ? "Fundadores" : "Founders", h: a("#fundadores") },
      ],
    },
    {
      k: "c",
      t: tituloCasos,
      items: [
        ...casos.map((c) => ({ t: c.nombre, h: rutaCaso(c.clave) })),
        { t: verTodos, h: "/casos-de-exito" },
      ],
    },
    {
      k: "r",
      t: t.navRec,
      items: [
        { t: es ? "Guía" : "Guide", h: "/guia" },
        { t: es ? "Alojamientos" : "Places", h: "/alojamientos" },
        { t: es ? "Embajadores" : "Ambassadors", h: "/embajadores" },
        {
          t: es ? "Reservas para cabañas" : "Bookings for cabins",
          h: "/motor-de-reservas-para-cabanas",
        },
        {
          t: es ? "Sin comisiones" : "No commissions",
          h: "/motor-de-reservas-sin-comisiones",
        },
      ],
    },
  ]

  const boton = (k: Panel, texto: string) => (
    <button
      type="button"
      onClick={() => setMenu(menu === k ? null : k)}
      aria-expanded={menu === k}
      className="pill"
      style={{ border: 0, background: menu === k ? "#E6FBFE" : "transparent" }}
    >
      {texto} ▾
    </button>
  )

  // Cualquier enlace del menú lo cierra.
  const cerrar = (e: React.MouseEvent) => {
    if (e.target instanceof Element && e.target.closest("a")) {
      setMenu(null)
      setMovil(false)
    }
  }

  return (
    <div className="nq nq-cabecera" onClick={cerrar}>
      <header style={{ position: "relative", zIndex: 20, borderBottom: "1px solid #E6ECEE" }}>
        <div
          className="w"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            paddingTop: 14,
            paddingBottom: 14,
          }}
        >
          <a
            href={inicio ? "#" : "/"}
            className="marca"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 21,
              fontWeight: 800,
              color: "#05708A",
              whiteSpace: "nowrap",
            }}
          >
            <Logo size={30} variant="oscuro" />
            Nos Quedamos
          </a>
          <nav className="desk" style={{ gap: 2, alignItems: "center", whiteSpace: "nowrap" }}>
            {boton("producto", t.navProd)}
            {boton("porque", t.navPor)}
            {boton("casos", tituloCasos)}
            {boton("recursos", t.navRec)}
            <a
              href={a("#planes")}
              style={{ padding: "12px 10px", fontWeight: 500, fontSize: 15 }}
            >
              {t.navPrecios}
            </a>
          </nav>
          <div
            style={{ display: "flex", alignItems: "center", gap: 10, whiteSpace: "nowrap" }}
          >
            {alCambiarIdioma ? (
              <button
                type="button"
                onClick={alCambiarIdioma}
                aria-label="Español / English"
                className="pill"
                style={{ display: "flex", alignItems: "center", gap: 8, padding: "9px 14px" }}
              >
                {es ? (
                  <svg width="24" height="16" viewBox="0 0 24 16" aria-hidden="true">
                    <rect width="24" height="16" fill="#74ACDF" />
                    <rect y="5.3" width="24" height="5.4" fill="#fff" />
                    <circle cx="12" cy="8" r="2" fill="#F6B40E" />
                  </svg>
                ) : (
                  <svg width="24" height="16" viewBox="0 0 60 40" aria-hidden="true">
                    <rect width="60" height="40" fill="#012169" />
                    <path d="M0,0 60,40M60,0 0,40" stroke="#fff" strokeWidth="8" />
                    <path d="M0,0 60,40M60,0 0,40" stroke="#C8102E" strokeWidth="3" />
                    <path d="M30,0V40M0,20H60" stroke="#fff" strokeWidth="13" />
                    <path d="M30,0V40M0,20H60" stroke="#C8102E" strokeWidth="8" />
                  </svg>
                )}
                <span>{es ? "ES" : "EN"}</span>
              </button>
            ) : null}
            <MarketingExitLink
              className="desk"
              href="/panel"
              style={{ fontWeight: 500, fontSize: 15 }}
            >
              {t.ingresa}
            </MarketingExitLink>
            <a
              // En las páginas de contenido el botón se ve también en el celular.
              className={inicio ? "desk btn" : "btn cta-cab"}
              data-meta-lead={cta.label}
              href={cta.href}
              style={{
                background: "#22D3EE",
                color: "#05333D",
              }}
            >
              {cta.label}
            </a>
            <button
              type="button"
              className="mob pill"
              onClick={() => setMovil(!movil)}
              aria-label={t.menu}
              aria-expanded={movil}
              style={{ padding: "9px 14px", fontSize: 20 }}
            >
              {movil ? "✕" : "☰"}
            </button>
          </div>
        </div>
        {movil ? (
          <div
            className="mob"
            style={{
              flexDirection: "column",
              gap: 6,
              padding: "8px 18px 22px",
              borderTop: "1px solid #E6ECEE",
            }}
          >
            {grupos.map((g) => (
              <div key={g.k} style={{ display: "flex", flexDirection: "column" }}>
                <button
                  type="button"
                  onClick={() => setGrupo(grupo === g.k ? null : g.k)}
                  aria-expanded={grupo === g.k}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "none",
                    border: 0,
                    borderBottom: "1px solid #EEF3F4",
                    padding: "16px 0",
                    font: "600 18px var(--nq-font)",
                    color: "#0B2A33",
                    cursor: "pointer",
                  }}
                >
                  <span>{g.t}</span>
                  <span>{grupo === g.k ? "−" : "+"}</span>
                </button>
                {grupo === g.k ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 2,
                      paddingLeft: 12,
                    }}
                  >
                    {g.items.map((i) => (
                      <a key={i.t} href={i.h} style={{ padding: "11px 0", fontSize: 16 }}>
                        {i.t}
                      </a>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
            <a
              href={a("#planes")}
              style={{ padding: "16px 0", fontWeight: 600, fontSize: 18 }}
            >
              {t.navPrecios}
            </a>
            <MarketingExitLink
              href="/panel"
              style={{ padding: "8px 0 16px", fontWeight: 600, fontSize: 18 }}
            >
              {t.ingresa}
            </MarketingExitLink>
            <a
              href={cta.href}
              data-meta-lead={cta.label}
              className="btn"
              style={{ background: "#22D3EE", color: "#05333D" }}
            >
              {cta.label}
            </a>
          </div>
        ) : null}
        {menu ? (
          <div
            className="desk"
            style={{
              position: "absolute",
              top: 74,
              left: 0,
              right: 0,
              zIndex: 5,
              padding: "0 24px",
              justifyContent: "center",
            }}
          >
            <div style={{ width: "100%", maxWidth: 1200 }}>
              {menu === "casos" ? (
                <div className="menu-casos">
                  {casos.map((c) => (
                    <a key={c.clave} href={rutaCaso(c.clave)} className="menu-caso">
                      {/* eslint-disable-next-line @next/next/no-img-element -- miniatura del menú */}
                      <img src={c.portada} alt="" loading="lazy" />
                      <strong>{c.nombre}</strong>
                      <span>{c.lugar}</span>
                    </a>
                  ))}
                  <MarketingExitLink href="/casos-de-exito" className="menu-todos">
                    {verTodos} →
                  </MarketingExitLink>
                </div>
              ) : (
                <Menu kind={menu} lang={lang} whatsapp={whatsapp} inicio={inicio} />
              )}
            </div>
          </div>
        ) : null}
      </header>
      {secciones.length > 0 ? (
        <nav className="secciones w" aria-label="En esta página">
          {secciones.map(([href, label]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
      ) : null}
    </div>
  )
}
