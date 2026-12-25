"use client"

import Image from "next/image"
import {
  CalendarSync,
  HeartHandshake,
  Leaf,
  MessageCircleOff,
  Moon,
  Wallet,
} from "lucide-react"
import { Fragment, useEffect, useState } from "react"
import { Logo } from "@/components/logo"
import { LoopVideo } from "@/components/landing/loop-video"
import { MarketingExitLink, recursos, ResourceLink } from "@/components/landing/site"
import { Hero } from "./hero"
import { Tipeo } from "./tipeo"
import { Logos, type LogoCliente } from "./logos"
import { Menu, type MenuKind } from "./menu"
import textos from "./textos.json"
import "./landing.css"

type Lang = "es" | "en"
// Las páginas de contenido navegan sin recargar; panel y anclas, con documento normal.
function EnlacePie(props: React.ComponentPropsWithoutRef<"a"> & { href: string }) {
  return props.href.startsWith("#") || props.href === "/panel" ? (
    <MarketingExitLink {...props} />
  ) : (
    <ResourceLink {...props} />
  )
}

const ICONOS = [Moon, MessageCircleOff, Wallet, CalendarSync, HeartHandshake, Leaf]
const COLORES = ["#2f6f80", "#2d3a2e", "#8a4b2a", "#7a2e4a", "#1f3a8a"]

export function Landing({
  logos,
  left,
  founderLink,
  planLinks,
  whatsapp,
  banner,
}: {
  logos: LogoCliente[]
  left: number | null
  founderLink: string
  planLinks: { Base: string; Pro: string }
  whatsapp: string
  banner?: React.ReactNode
}) {
  const [s, setState] = useState({
    lang: "es" as Lang,
    menu: null as MenuKind | null,
    movil: false,
    grupo: null as string | null,
    fun: 0,
    linea: 0,
    faq: null as number | null,
    reservas: 8,
    valor: 300000,
    lugar: "",
    color: COLORES[0],
    persona: "",
    unid: 1,
    dia: 0,
    hora: 0,
    paso: 1,
  })
  type State = typeof s
  const patch = (o: Partial<State>) => setState((prev) => ({ ...prev, ...o }))

  useEffect(() => {
    const onScroll = () => {
      const el = document.getElementById("nq-linea")
      if (!el) return
      const r = el.getBoundingClientRect()
      const h = window.innerHeight
      if (r.top > h || r.bottom < 0) return
      const linea = Math.max(0, Math.min(5, Math.floor((h * 0.6 - r.top) / (r.height / 6))))
      setState((prev) => (prev.linea === linea ? prev : { ...prev, linea }))
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const t = textos[s.lang]
  const es = s.lang === "es"
  const pesos = (n: number) =>
    (es ? "$ " : "ARS ") + Math.round(n).toLocaleString(es ? "es-AR" : "en-US")
  const opciones = (lista: string[], campo: "unid" | "dia" | "hora") =>
    lista.map((x, i) => ({
      t: x,
      cls: s[campo] === i ? "pill on" : "pill",
      elegir: () => patch({ [campo]: i }),
    }))
  const abrirMenu = (k: MenuKind) => () => patch({ menu: s.menu === k ? null : k })
  const fondo = (k: MenuKind) => (s.menu === k ? "#E6FBFE" : "transparent")
  const explorar: [string, string][] = [
    ["#como", es ? "Cómo funciona" : "How it works"],
    ["#funciones", es ? "Funciones" : "Features"],
    ["#planes", es ? "Precios" : "Pricing"],
    ["#fundadores", es ? "Fundadores" : "Founders"],
    ["/embajadores", es ? "Embajadores" : "Ambassadors"],
    ["/alojamientos", es ? "Alojamientos" : "Places"],
    ["/panel", es ? "Ingresá a tu panel" : "Log in to your panel"],
  ]
  const legal: [string, string][] = [
    ["/privacidad", es ? "Privacidad" : "Privacy"],
    ["/terminos", es ? "Términos" : "Terms"],
    ["/eliminar-datos", es ? "Eliminar datos" : "Delete data"],
    ["/estado", es ? "Estado del sistema" : "System status"],
  ]
  const grupos = [
    {
      k: "p",
      t: t.navProd,
      items: t.funs.slice(0, 4).map((f) => ({ t: f.t, h: "#funciones" })),
    },
    {
      k: "q",
      t: t.navPor,
      items: [
        { t: t.datosA + " " + t.datosB, h: "#linea" },
        { t: t.calA + " " + t.calB, h: "#calculadora" },
        { t: explorar[3][1], h: "#fundadores" },
      ],
    },
    {
      k: "r",
      t: t.navRec,
      items: recursos.filter((r) => r.enFooter).map((r) => ({ t: r.label, h: r.href })),
    },
  ].map((g) => ({
    ...g,
    abierto: s.grupo === g.k,
    icono: s.grupo === g.k ? "−" : "+",
    abrir: () => patch({ grupo: s.grupo === g.k ? null : g.k }),
  }))
  const lugarVisto = s.lugar.trim() || "Cabañas del Lago"
  const slug = lugarVisto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
  const resumenTxt = [
    s.persona,
    lugarVisto,
    t.unid + ": " + t.unidades[s.unid],
    t.dias[s.dia] + " " + t.horas[s.hora],
  ]
    .filter(Boolean)
    .join(" · ")
  const saludo = es
    ? "Hola, quiero agendar una demo de Nos Quedamos. "
    : "Hi, I would like to book a Nos Quedamos demo. "
  const paso = (n: number) => (s.paso === n ? "#05708A" : "#5B7078")

  const v = {
    t,
    lang: s.lang,
    esES: es,
    esEN: !es,
    cambiaIdioma: () => patch({ lang: es ? "en" : "es" }),
    menu: s.menu ?? "producto",
    abierto: !!s.menu,
    tProducto: abrirMenu("producto"),
    tPorque: abrirMenu("porque"),
    tRecursos: abrirMenu("recursos"),
    bgProducto: fondo("producto"),
    bgPorque: fondo("porque"),
    bgRecursos: fondo("recursos"),
    movil: s.movil,
    iconoMenu: s.movil ? "✕" : "☰",
    tMovil: () => patch({ movil: !s.movil }),
    gruposMovil: grupos,
    acordeon: t.funs.map((f, i) => ({
      t: f.t,
      d: f.d,
      abierto: s.fun === i,
      icono: s.fun === i ? "−" : "+",
      color: s.fun === i ? "#05708A" : "#0B2A33",
      abrir: () => patch({ fun: i }),
    })),
    actual: t.funs[s.fun],
    avance: ((s.linea + 0.5) / 6) * 100 + "%",
    pasosLinea: t.linea.map((p, i) => ({
      ...p,
      n: i + 1,
      ir: () => patch({ linea: i }),
      fondo: s.linea === i ? "#fff" : "transparent",
      punto: i <= s.linea ? "#22D3EE" : "#fff",
      num: i <= s.linea ? "#05333D" : "#05708A",
    })),
    preguntas: t.faqs.map((p, i) => ({
      q: p.q,
      a: p.a,
      abierto: s.faq === i,
      icono: s.faq === i ? "−" : "+",
      abrir: () => patch({ faq: s.faq === i ? null : i }),
    })),
    reservas: s.reservas,
    valor: s.valor,
    valorTxt: pesos(s.valor),
    comision: pesos(s.reservas * s.valor * 0.15),
    cambiaReservas: (e: React.ChangeEvent<HTMLInputElement>) =>
      patch({ reservas: Number(e.target.value) }),
    cambiaValor: (e: React.ChangeEvent<HTMLInputElement>) =>
      patch({ valor: Number(e.target.value) }),
    lugar: s.lugar,
    lugarVisto,
    dominio: "nosquedamos.com.ar/" + slug,
    tinte: s.color,
    cambiaLugar: (e: React.ChangeEvent<HTMLInputElement>) => patch({ lugar: e.target.value }),
    colores: COLORES.map((c) => ({
      c,
      borde: s.color === c ? "#22D3EE" : "#fff",
      elegir: () => patch({ color: c }),
    })),
    calendario: Array.from({ length: 14 }, (_, i) => ({
      n: i + 4,
      f: i >= 5 && i <= 7 ? s.color : "#F5F8F9",
      c: i >= 5 && i <= 7 ? "#fff" : "#0B2A33",
    })),
    cupos: Array.from({ length: 10 }, (_, i) =>
      left !== null && i < 10 - left ? "#22D3EE" : "#D5E6EA",
    ),
    quedan:
      left === null
        ? ""
        : left === 0
          ? es
            ? "Los 10 lugares ya tienen dueño. ¡Gracias!"
            : "All 10 spots are taken. Thank you!"
          : es
            ? "Quedan " + left + " de 10 lugares"
            : left + " of 10 spots left",
    persona: s.persona,
    cambiaPersona: (e: React.ChangeEvent<HTMLInputElement>) =>
      patch({ persona: e.target.value }),
    opUnid: opciones(t.unidades, "unid"),
    opDias: opciones(t.dias, "dia"),
    opHoras: opciones(t.horas, "hora"),
    e1: s.paso === 1,
    e2: s.paso === 2,
    e3: s.paso === 3,
    hayAtras: s.paso > 1,
    haySig: s.paso < 3,
    atras: () => patch({ paso: s.paso - 1 }),
    sig: () => patch({ paso: s.paso + 1 }),
    c1: paso(1),
    c2: paso(2),
    c3: paso(3),
    resumenTxt,
    // El bot de WhatsApp reconoce este texto y responde con la simulación.
    prueba:
      whatsapp +
      "?text=" +
      encodeURIComponent("Hola, quiero hacer una reserva de prueba con: " + s.lugar.trim()),
    wa: whatsapp + "?text=" + encodeURIComponent(saludo + resumenTxt),
    explorar,
    legal,
    ejemploReal: es ? "Ejemplo real: Alma Calma" : "Live example: Alma Calma",
  }

  // Cualquier ancla del menú lo cierra.
  const cerrar = (e: React.MouseEvent) => {
    if (e.target instanceof Element && e.target.closest("a"))
      patch({ menu: null, movil: false })
  }

  return (
    <div className="nq" lang={es ? "es-AR" : "en"} onClick={cerrar}>
      <div
        style={{
          fontFamily: "var(--nq-font)",
          color: "#0B2A33",
          background: "#fff",
          overflow: "hidden",
        }}
      >
        <header
          style={{ position: "relative", zIndex: 20, borderBottom: "1px solid #E6ECEE" }}
        >
          <div
            className="w"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
              paddingTop: "14px",
              paddingBottom: "14px",
            }}
          >
            <div
              className="marca"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "21px",
                fontWeight: "800",
                color: "#05708A",
                whiteSpace: "nowrap",
              }}
            >
              <Logo size={30} variant="oscuro" />
              Nos Quedamos
            </div>
            <nav className="desk" style={{ gap: "2px", alignItems: "center" }}>
              <button
                onClick={v.tProducto}
                className="pill"
                style={{ border: "0", background: v.bgProducto }}
              >
                {v.t.navProd}
                {" ▾"}
              </button>
              <button
                onClick={v.tPorque}
                className="pill"
                style={{ border: "0", background: v.bgPorque }}
              >
                {v.t.navPor}
                {" ▾"}
              </button>
              <button
                onClick={v.tRecursos}
                className="pill"
                style={{ border: "0", background: v.bgRecursos }}
              >
                {v.t.navRec}
                {" ▾"}
              </button>
              <a
                href="#planes"
                style={{ padding: "12px 14px", fontWeight: "500", fontSize: "15px" }}
              >
                {v.t.navPrecios}
              </a>
            </nav>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <button
                onClick={v.cambiaIdioma}
                aria-label="Español / English"
                className="pill"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "9px 14px",
                }}
              >
                {v.esES ? (
                  <>
                    <svg width="24" height="16" viewBox="0 0 24 16" aria-hidden="true">
                      <rect width="24" height="16" fill="#74ACDF" />
                      <rect y="5.3" width="24" height="5.4" fill="#fff" />
                      <circle cx="12" cy="8" r="2" fill="#F6B40E" />
                    </svg>
                    <span>{"ES"}</span>
                  </>
                ) : null}
                {v.esEN ? (
                  <>
                    <svg width="24" height="16" viewBox="0 0 60 40" aria-hidden="true">
                      <rect width="60" height="40" fill="#012169" />
                      <path d="M0,0 60,40M60,0 0,40" stroke="#fff" strokeWidth="8" />
                      <path d="M0,0 60,40M60,0 0,40" stroke="#C8102E" strokeWidth="3" />
                      <path d="M30,0V40M0,20H60" stroke="#fff" strokeWidth="13" />
                      <path d="M30,0V40M0,20H60" stroke="#C8102E" strokeWidth="8" />
                    </svg>
                    <span>{"EN"}</span>
                  </>
                ) : null}
              </button>
              <MarketingExitLink
                className="desk"
                href="/panel"
                style={{ fontWeight: "500", fontSize: "15px" }}
              >
                {v.t.ingresa}
              </MarketingExitLink>
              <a
                className="desk btn"
                href="#demo"
                style={{
                  background: "#22D3EE",
                  color: "#05333D",
                  padding: "13px 22px",
                  fontSize: "15px",
                }}
              >
                {v.t.demo}
                {" →"}
              </a>
              <button
                className="mob pill"
                onClick={v.tMovil}
                aria-label={v.t.menu}
                style={{ padding: "9px 14px", fontSize: "20px" }}
              >
                {v.iconoMenu}
              </button>
            </div>
          </div>
          {v.movil ? (
            <>
              <div
                className="mob"
                style={{
                  flexDirection: "column",
                  gap: "6px",
                  padding: "8px 18px 22px",
                  borderTop: "1px solid #E6ECEE",
                }}
              >
                {v.gruposMovil.map((g, gIdx) => (
                  <Fragment key={gIdx}>
                    <button
                      onClick={g.abrir}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        background: "none",
                        border: "0",
                        borderBottom: "1px solid #EEF3F4",
                        padding: "16px 0",
                        font: "600 18px var(--nq-font)",
                        color: "#0B2A33",
                        cursor: "pointer",
                      }}
                    >
                      <span>{g.t}</span>
                      <span>{g.icono}</span>
                    </button>
                    {g.abierto ? (
                      <>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                            paddingLeft: "12px",
                          }}
                        >
                          {g.items.map((i, iIdx) => (
                            <Fragment key={iIdx}>
                              <a href={i.h} style={{ padding: "11px 0", fontSize: "16px" }}>
                                {i.t}
                              </a>
                            </Fragment>
                          ))}
                        </div>
                      </>
                    ) : null}
                  </Fragment>
                ))}
                <a
                  href="#planes"
                  onClick={v.tMovil}
                  style={{ padding: "16px 0", fontWeight: "600", fontSize: "18px" }}
                >
                  {v.t.navPrecios}
                </a>
                <MarketingExitLink
                  href="/panel"
                  style={{ padding: "8px 0 16px", fontWeight: "600", fontSize: "18px" }}
                >
                  {v.t.ingresa}
                </MarketingExitLink>
                <a
                  href="#demo"
                  onClick={v.tMovil}
                  className="btn"
                  style={{ background: "#22D3EE", color: "#05333D" }}
                >
                  {v.t.demo}
                  {" →"}
                </a>
              </div>
            </>
          ) : null}
          {v.abierto ? (
            <>
              <div
                className="desk"
                style={{
                  position: "absolute",
                  top: "74px",
                  left: "0",
                  right: "0",
                  zIndex: "5",
                  padding: "0 24px",
                  justifyContent: "center",
                }}
              >
                <div style={{ width: "100%", maxWidth: "1200px" }}>
                  <Menu kind={v.menu} lang={v.lang} whatsapp={founderLink} />
                </div>
              </div>
            </>
          ) : null}
        </header>
        {banner}
        <main>
          <section className="w g2" style={{ paddingTop: "64px", paddingBottom: "56px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
              <p style={{ margin: "0", fontWeight: "600", color: "#05708A" }}>{v.t.eyebrow}</p>
              <h1 className="h1">
                {v.t.h1a}{" "}
                <span style={{ fontWeight: "800" }}>
                  {v.t.h1b}
                  <span style={{ color: "#22D3EE" }}>{"."}</span>
                </span>
              </h1>
              <div
                style={{
                  fontSize: "24px",
                  fontWeight: "600",
                  color: "#05708A",
                  minHeight: "62px",
                }}
              >
                <Tipeo key={s.lang} frases={v.t.frases} />
              </div>
              <p
                style={{
                  margin: "0",
                  fontSize: "19px",
                  lineHeight: "1.55",
                  color: "#47606A",
                  maxWidth: "520px",
                }}
              >
                {v.t.heroP}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                <a
                  data-meta-lead="Prueba"
                  href={founderLink}
                  className="btn"
                  style={{ background: "#22D3EE", color: "#05333D" }}
                >
                  {v.t.probar}
                  {" →"}
                </a>
                <a
                  href="#como"
                  className="btn"
                  style={{ border: "1px solid #C9D6DA", fontWeight: "500" }}
                >
                  {v.t.como}
                  {" ↓"}
                </a>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "20px",
                  fontSize: "14px",
                  color: "#47606A",
                }}
              >
                <span>{v.t.desde}</span>
                <span>{v.t.sinperm}</span>
                <span>{v.t.sininst}</span>
              </div>
            </div>
            <Hero lang={v.lang} />
          </section>
          {logos.length > 0 ? (
            <section className="w" style={{ paddingBottom: "56px", textAlign: "center" }}>
              <p style={{ margin: "0 0 22px", color: "#47606A" }}>{v.t.yaEstan}</p>
              <Logos items={logos} />
            </section>
          ) : null}
          <section style={{ background: "#F5F8F9", padding: "72px 0" }}>
            <div className="w">
              <div style={{ textAlign: "center", marginBottom: "36px" }}>
                <div className="k">{v.t.datosK}</div>
                <h2 className="h2">
                  {v.t.datosA} <b>{v.t.datosB}</b>
                </h2>
              </div>
              <div className="g4">
                {v.t.stats.map((s, sIdx) => (
                  <Fragment key={sIdx}>
                    <div
                      style={{
                        background: "#fff",
                        borderRadius: "24px",
                        padding: "28px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      <div
                        style={{
                          fontSize: "52px",
                          fontWeight: "300",
                          color: "#05708A",
                          letterSpacing: "-0.03em",
                        }}
                      >
                        {s.n}
                      </div>
                      <div style={{ lineHeight: "1.5" }}>{s.t}</div>
                      <div style={{ flex: "1" }} />
                      <a
                        href={s.u}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          fontSize: "12px",
                          color: "#5B7078",
                          textDecoration: "underline",
                        }}
                      >
                        {v.t.fuente}
                        {": "}
                        {s.f}
                      </a>
                    </div>
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          <section
            id="por-que"
            style={{
              margin: "16px",
              background: "#0B2A33",
              color: "#fff",
              borderRadius: "40px",
              padding: "72px 0",
            }}
          >
            <div className="w">
              <div style={{ textAlign: "center", marginBottom: "40px" }}>
                <div className="k" style={{ color: "#22D3EE" }}>
                  {v.t.probK}
                </div>
                <h2 className="h2">
                  {v.t.probA} <br />
                  <b>{v.t.probB}</b>
                </h2>
                <p style={{ margin: "14px 0 0", fontSize: "18px", color: "#C3D5DA" }}>
                  {v.t.probP}
                </p>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "48px",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: "300px",
                    maxWidth: "100%",
                    height: "600px",
                    background: "#04161B",
                    borderRadius: "52px",
                    padding: "11px",
                    boxShadow: "0 40px 80px rgba(0,0,0,.35)",
                    flex: "none",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      borderRadius: "42px",
                      overflow: "hidden",
                      background: "#EFEAE2",
                      display: "flex",
                      flexDirection: "column",
                      color: "#222",
                      fontSize: "14px",
                    }}
                  >
                    <div
                      style={{
                        background: "#0B4F4A",
                        color: "#fff",
                        padding: "10px 18px 12px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          fontSize: "11px",
                        }}
                      >
                        <span>{"22:14"}</span>
                        <span
                          style={{
                            width: "86px",
                            height: "22px",
                            borderRadius: "12px",
                            background: "#04161B",
                          }}
                        />
                        <span>{"▮▮▮ 76%"}</span>
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          marginTop: "10px",
                        }}
                      >
                        <span
                          style={{
                            width: "34px",
                            height: "34px",
                            borderRadius: "50%",
                            background: "#22D3EE",
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: "600" }}>{v.t.chatNombre}</div>
                          <div className="m m3b" style={{ fontSize: "11px", opacity: ".8" }}>
                            {v.t.chatVisto}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        flex: "1",
                        padding: "14px 12px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "9px",
                      }}
                    >
                      <div
                        className="m m1"
                        style={{
                          background: "#fff",
                          borderRadius: "4px 16px 16px 16px",
                          padding: "9px 13px",
                          alignSelf: "flex-start",
                          maxWidth: "85%",
                        }}
                      >
                        {v.t.c1}{" "}
                        <span style={{ color: "#6B6B6B", fontSize: "11px" }}>{"22:14"}</span>
                      </div>
                      <div
                        className="m m2"
                        style={{
                          background: "#fff",
                          borderRadius: "4px 16px 16px 16px",
                          padding: "9px 13px",
                          alignSelf: "flex-start",
                          maxWidth: "85%",
                        }}
                      >
                        {v.t.c2}{" "}
                        <span style={{ color: "#6B6B6B", fontSize: "11px" }}>{"22:31"}</span>
                      </div>
                      <div
                        className="m m3"
                        style={{
                          background: "#fff",
                          borderRadius: "4px 16px 16px 16px",
                          padding: "9px 13px",
                          alignSelf: "flex-start",
                          maxWidth: "85%",
                        }}
                      >
                        {v.t.c3}{" "}
                        <span style={{ color: "#6B6B6B", fontSize: "11px" }}>{"22:58"}</span>
                      </div>
                      <div
                        className="m m4"
                        style={{
                          alignSelf: "center",
                          background: "#FFE0DC",
                          color: "#8A1F11",
                          borderRadius: "999px",
                          padding: "6px 14px",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        {v.t.sinresp}
                      </div>
                      <div
                        className="m m5"
                        style={{
                          background: "#fff",
                          borderRadius: "4px 16px 16px 16px",
                          padding: "9px 13px",
                          alignSelf: "flex-start",
                          maxWidth: "85%",
                        }}
                      >
                        {v.t.c4}{" "}
                        <span style={{ color: "#6B6B6B", fontSize: "11px" }}>{"23:02"}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", padding: "10px 12px 18px" }}>
                      <span
                        style={{
                          flex: "1",
                          background: "#fff",
                          borderRadius: "999px",
                          padding: "10px 16px",
                          color: "#8A8A8A",
                        }}
                      >
                        {v.t.chatEscribir}
                      </span>
                      <span
                        style={{
                          width: "40px",
                          height: "40px",
                          borderRadius: "50%",
                          background: "#0B4F4A",
                        }}
                      />
                    </div>
                  </div>
                </div>
                <div style={{ flex: "1 1 280px", maxWidth: "460px" }}>
                  <h3 style={{ margin: "0 0 16px", fontSize: "32px", fontWeight: "800" }}>
                    {v.t.solT}
                  </h3>
                  <p
                    style={{
                      margin: "0",
                      fontSize: "18px",
                      lineHeight: "1.6",
                      color: "#C3D5DA",
                    }}
                  >
                    {v.t.solP}
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="w" style={{ paddingTop: "80px" }}>
            <div style={{ textAlign: "center", marginBottom: "40px" }}>
              <div className="k">{v.t.razonesK}</div>
              <h2 className="h2">
                {v.t.razonesA} <b>{v.t.razonesB}</b>
              </h2>
            </div>
            <div className="g3">
              {v.t.razones.map((r, i) => {
                const Icono = ICONOS[i]
                return (
                  <article
                    key={r.t}
                    style={{ background: "#F5F8F9", borderRadius: "24px", padding: "28px" }}
                  >
                    <Icono size={26} color="#05708A" aria-hidden />
                    <h3 style={{ margin: "16px 0 8px", fontSize: "20px" }}>{r.t}</h3>
                    <p style={{ margin: "0", lineHeight: "1.55", color: "#47606A" }}>{r.d}</p>
                  </article>
                )
              })}
            </div>
          </section>
          <section
            id="videos"
            style={{ background: "#F5F8F9", padding: "80px 0", marginTop: "80px" }}
          >
            <div className="w">
              <div style={{ textAlign: "center", marginBottom: "40px" }}>
                <div className="k">{v.t.videoK}</div>
                <h2 className="h2">
                  {v.t.videoA} <b>{v.t.videoB}</b>
                </h2>
              </div>
              <div className="videos">
                <figure style={{ margin: "0" }}>
                  <div className="marco">
                    <LoopVideo
                      src="/videos/huesped.mp4"
                      poster="/videos/huesped.jpg"
                      label={v.t.v1a}
                    />
                  </div>
                  <figcaption style={{ marginTop: "16px", lineHeight: "1.55" }}>
                    <strong>{v.t.v1t}</strong>{" "}
                    <span style={{ color: "#47606A" }}>{v.t.v1d}</span>
                  </figcaption>
                </figure>
                <figure style={{ margin: "0 auto", width: "100%", maxWidth: "300px" }}>
                  <div className="marco-celular">
                    <LoopVideo
                      src="/videos/celular.mp4"
                      poster="/videos/celular.jpg"
                      label={v.t.v2a}
                    />
                  </div>
                  <figcaption
                    style={{ marginTop: "16px", textAlign: "center", lineHeight: "1.55" }}
                  >
                    <strong>{v.t.v2t}</strong>{" "}
                    <span style={{ color: "#47606A" }}>{v.t.v2d}</span>
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>
          <section
            id="funciones"
            className="w"
            style={{ paddingTop: "80px", paddingBottom: "80px" }}
          >
            <div style={{ textAlign: "center", marginBottom: "40px" }}>
              <div className="k">{v.t.funK}</div>
              <h2 className="h2">
                {v.t.funA} <b>{v.t.funB}</b>
              </h2>
            </div>
            <div className="g2" style={{ alignItems: "start" }}>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {v.acordeon.map((f, fIdx) => (
                  <Fragment key={fIdx}>
                    <div style={{ borderBottom: "1px solid #E1EAEC" }}>
                      <button
                        onClick={f.abrir}
                        style={{
                          width: "100%",
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "12px",
                          textAlign: "left",
                          background: "none",
                          border: "0",
                          padding: "20px 0",
                          font: "600 21px var(--nq-font)",
                          color: f.color,
                          cursor: "pointer",
                        }}
                      >
                        <span>{f.t}</span>
                        <span>{f.icono}</span>
                      </button>
                      {f.abierto ? (
                        <>
                          <p
                            className="pop"
                            style={{ margin: "0 0 20px", lineHeight: "1.6", color: "#47606A" }}
                          >
                            {f.d}
                          </p>
                        </>
                      ) : null}
                    </div>
                  </Fragment>
                ))}
              </div>
              <div
                style={{
                  background: "linear-gradient(150deg,#E6FBFE,#F5F8F9)",
                  borderRadius: "36px",
                  padding: "28px",
                  minHeight: "440px",
                }}
              >
                <div
                  style={{
                    background: "#fff",
                    borderRadius: "24px",
                    padding: "28px",
                    boxShadow: "0 24px 50px rgba(11,42,51,.12)",
                  }}
                >
                  <div style={{ fontSize: "12px", color: "#5B7078" }}>{v.t.ejNums}</div>
                  <div
                    style={{
                      fontSize: "64px",
                      fontWeight: "800",
                      color: "#05708A",
                      letterSpacing: "-0.03em",
                    }}
                  >
                    {v.actual.big}
                  </div>
                  <div style={{ marginBottom: "20px", color: "#47606A" }}>{v.actual.sub}</div>
                  {v.actual.r.map((r, rIdx) => (
                    <Fragment key={rIdx}>
                      <div
                        className="pop"
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: "12px",
                          background: "#F5F8F9",
                          borderRadius: "14px",
                          padding: "14px 16px",
                          marginTop: "10px",
                        }}
                      >
                        <span>{r.a}</span>
                        <span style={{ fontWeight: "600", textAlign: "right" }}>{r.v}</span>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </div>
            </div>
          </section>
          <section id="linea" style={{ background: "#F5F8F9", padding: "80px 0" }}>
            <div className="w" style={{ maxWidth: "760px" }}>
              <div style={{ textAlign: "center", marginBottom: "44px" }}>
                <div className="k">{v.t.lineaK}</div>
                <h2 className="h2">
                  {v.t.lineaA} <b>{v.t.lineaB}</b>
                </h2>
              </div>
              <div id="nq-linea" style={{ position: "relative", paddingLeft: "56px" }}>
                <div
                  style={{
                    position: "absolute",
                    left: "18px",
                    top: "8px",
                    bottom: "8px",
                    width: "3px",
                    background: "#DCE6E9",
                    borderRadius: "3px",
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: v.avance,
                      background: "#22D3EE",
                      borderRadius: "3px",
                      transition: "height .25s",
                    }}
                  />
                </div>
                {v.pasosLinea.map((p, pIdx) => (
                  <Fragment key={pIdx}>
                    <button
                      onClick={p.ir}
                      style={{
                        position: "relative",
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        background: p.fondo,
                        border: "0",
                        borderRadius: "22px",
                        padding: "22px 24px",
                        marginBottom: "14px",
                        fontFamily: "var(--nq-font)",
                        color: "#0B2A33",
                        cursor: "pointer",
                        transition: "background .25s",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          left: "-56px",
                          top: "20px",
                          width: "40px",
                          height: "40px",
                          borderRadius: "50%",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontWeight: "800",
                          background: p.punto,
                          color: p.num,
                          border: "2px solid #22D3EE",
                        }}
                      >
                        {p.n}
                      </span>
                      <span style={{ display: "block", fontSize: "22px", fontWeight: "600" }}>
                        {p.t}
                      </span>
                      <span
                        style={{
                          display: "block",
                          marginTop: "6px",
                          fontSize: "16px",
                          lineHeight: "1.55",
                          color: "#47606A",
                        }}
                      >
                        {p.d}
                      </span>
                    </button>
                  </Fragment>
                ))}
              </div>
            </div>
          </section>
          <section
            id="canales"
            className="w"
            style={{ paddingTop: "80px", paddingBottom: "72px", textAlign: "center" }}
          >
            <div className="k">{v.t.canK}</div>
            <h2 className="h2">
              {v.t.canA} <b>{v.t.canB}</b>
            </h2>
            <p
              style={{
                margin: "16px auto 24px",
                maxWidth: "640px",
                lineHeight: "1.6",
                color: "#47606A",
              }}
            >
              {v.t.canP}
            </p>
            <div className="orbita">
              <svg
                viewBox="0 0 1000 480"
                preserveAspectRatio="none"
                style={{ position: "absolute", inset: "0", width: "100%", height: "100%" }}
                fill="none"
                aria-hidden="true"
              >
                <ellipse
                  className="flow"
                  cx="500"
                  cy="240"
                  rx="420"
                  ry="200"
                  stroke="#7FDDEB"
                  strokeWidth="2"
                />
                <ellipse cx="500" cy="240" rx="230" ry="96" stroke="#CDEFF4" strokeWidth="2" />
              </svg>
              <div className="centro">
                <svg
                  width="74"
                  height="74"
                  viewBox="4 8 92 86"
                  fill="none"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M10,46 L50,14 L90,46" stroke="#fff" />
                  <path d="M30,88 V66 A20,20 0 0 1 70,66 V88" stroke="#22D3EE" />
                </svg>
              </div>
              <div
                className="nodo float"
                style={{ left: "27%", top: "14%", animationDelay: "-0s" }}
              >
                <span style={{ color: "#1FA855" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z" />
                  </svg>
                </span>
                <small>{"WhatsApp"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "56%", top: "6%", animationDelay: "-1s" }}
              >
                <span style={{ color: "#D6336C" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="7" width="18" height="13" rx="3" />
                    <circle cx="12" cy="13.5" r="3.5" />
                    <path d="M8 7l1.5-3h5L16 7" />
                  </svg>
                </span>
                <small>{"Instagram"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "84%", top: "22%", animationDelay: "-2s" }}
              >
                <span style={{ color: "#111" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 18V5l11-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="17" cy="16" r="3" />
                  </svg>
                </span>
                <small>{"TikTok"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "92%", top: "55%", animationDelay: "-3s" }}
              >
                <span style={{ color: "#2563EB" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-4-4" />
                  </svg>
                </span>
                <small>{"Google"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "74%", top: "84%", animationDelay: "-4s" }}
              >
                <span style={{ color: "#D9480F" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="16" rx="2" />
                    <path d="M3 10h18M8 3v4M16 3v4" />
                  </svg>
                </span>
                <small>{"Airbnb · Booking"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "46%", top: "92%", animationDelay: "-1.5s" }}
              >
                <span style={{ color: "#0284C7" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20M6 15h4" />
                  </svg>
                </span>
                <small>{"Mercado Pago"}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "19%", top: "80%", animationDelay: "-2.5s" }}
              >
                <span style={{ color: "#0B2A33" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="7" height="7" />
                    <rect x="14" y="3" width="7" height="7" />
                    <rect x="3" y="14" width="7" height="7" />
                    <path d="M14 14h3v3h-3zM21 14v7h-4" />
                  </svg>
                </span>
                <small>{v.t.qr}</small>
              </div>
              <div
                className="nodo float"
                style={{ left: "8%", top: "46%", animationDelay: "-3.5s" }}
              >
                <span style={{ color: "#7C3AED" }}>
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="M3 7l9 6 9-6" />
                  </svg>
                </span>
                <small>{"Email"}</small>
              </div>
            </div>
            <div
              className="g3"
              style={{ gap: "0", borderTop: "1px solid #E1EAEC", marginTop: "16px" }}
            >
              <div style={{ padding: "26px" }}>
                <div className="cifra">{"24/7"}</div>
                <div style={{ color: "#47606A" }}>{v.t.cif1}</div>
              </div>
              <div style={{ padding: "26px" }}>
                <div className="cifra">{"0%"}</div>
                <div style={{ color: "#47606A" }}>{v.t.cif2}</div>
              </div>
              <div style={{ padding: "26px" }}>
                <div className="cifra">{v.t.cif3n}</div>
                <div style={{ color: "#47606A" }}>{v.t.cif3}</div>
              </div>
            </div>
            <p style={{ margin: "8px 0 0", fontSize: "14px", color: "#5B7078" }}>{v.t.prox}</p>
          </section>
          <section id="como" style={{ background: "#F2FBFD", padding: "80px 0" }}>
            <div className="w">
              <div style={{ textAlign: "center", marginBottom: "36px" }}>
                <h2 className="h2">
                  {v.t.pasA} <b>{v.t.pasB}</b>
                </h2>
                <p style={{ margin: "12px 0 0", color: "#47606A" }}>{v.t.pasP}</p>
              </div>
              <div className="g3">
                <div style={{ background: "#fff", borderRadius: "28px", padding: "30px" }}>
                  <div
                    style={{
                      fontFamily: "var(--nq-display)",
                      fontSize: "56px",
                      color: "#05708A",
                    }}
                  >
                    {"01"}
                  </div>
                  <h3 style={{ margin: "0 0 8px", fontSize: "22px" }}>{v.t.p1t}</h3>
                  <p style={{ margin: "0", lineHeight: "1.55", color: "#47606A" }}>
                    {v.t.p1d}
                  </p>
                </div>
                <div style={{ background: "#fff", borderRadius: "28px", padding: "30px" }}>
                  <div
                    style={{
                      fontFamily: "var(--nq-display)",
                      fontSize: "56px",
                      color: "#05708A",
                    }}
                  >
                    {"02"}
                  </div>
                  <h3 style={{ margin: "0 0 8px", fontSize: "22px" }}>{v.t.p2t}</h3>
                  <p style={{ margin: "0", lineHeight: "1.55", color: "#47606A" }}>
                    {v.t.p2d}
                  </p>
                </div>
                <div style={{ background: "#fff", borderRadius: "28px", padding: "30px" }}>
                  <div
                    style={{
                      fontFamily: "var(--nq-display)",
                      fontSize: "56px",
                      color: "#05708A",
                    }}
                  >
                    {"03"}
                  </div>
                  <h3 style={{ margin: "0 0 8px", fontSize: "22px" }}>{v.t.p3t}</h3>
                  <p style={{ margin: "0", lineHeight: "1.55", color: "#47606A" }}>
                    {v.t.p3d}
                  </p>
                </div>
              </div>
            </div>
          </section>
          <section className="w g2" style={{ paddingTop: "80px", paddingBottom: "80px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
              <h2 className="h2">
                {v.t.verA} <b>{v.t.verB}</b>
              </h2>
              <p style={{ margin: "0", color: "#47606A" }}>{v.t.verP}</p>
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  fontWeight: "600",
                }}
              >
                {v.t.nombre}
                <input
                  className="in"
                  value={v.lugar}
                  onChange={v.cambiaLugar}
                  placeholder="Cabañas del Lago"
                />
              </label>
              <div style={{ fontWeight: "600" }}>{v.t.color}</div>
              <div style={{ display: "flex", gap: "12px" }}>
                {v.colores.map((c, cIdx) => (
                  <Fragment key={cIdx}>
                    <button
                      onClick={c.elegir}
                      aria-label={c.c}
                      style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "50%",
                        border: `4px solid ${c.borde}`,
                        background: c.c,
                        cursor: "pointer",
                      }}
                    />
                  </Fragment>
                ))}
              </div>
              <a
                data-meta-lead="Reserva de prueba"
                href={v.prueba}
                className="btn"
                style={{ alignSelf: "flex-start", background: "#22D3EE", color: "#05333D" }}
              >
                {es ? "Hacé una reserva de prueba" : "Try a test booking"} →
              </a>
              <a
                href="#demo"
                className="btn"
                style={{ alignSelf: "flex-start", background: "#0B2A33", color: "#fff" }}
              >
                {v.t.quiero}
                {" →"}
              </a>
            </div>
            <div
              style={{
                justifySelf: "center",
                width: "100%",
                maxWidth: "340px",
                border: "10px solid #04161B",
                borderRadius: "44px",
                overflow: "hidden",
                background: "#fff",
              }}
            >
              <div
                style={{
                  background: v.tinte,
                  color: "#fff",
                  padding: "26px 20px 18px",
                  fontSize: "21px",
                  fontWeight: "800",
                }}
              >
                {v.lugarVisto}
                <div style={{ fontSize: "12px", fontWeight: "400", opacity: ".85" }}>
                  {v.dominio}
                </div>
              </div>
              <Image
                src="/alma-calma/p153.jpg"
                width={700}
                height={400}
                alt={v.t.altVista}
                style={{
                  width: "100%",
                  height: "190px",
                  objectFit: "cover",
                  display: "block",
                }}
              />
              <div
                style={{
                  padding: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                }}
              >
                <div style={{ fontWeight: "600" }}>{v.t.elegir}</div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(7,1fr)",
                    gap: "6px",
                    fontSize: "13px",
                    textAlign: "center",
                  }}
                >
                  {v.calendario.map((d, dIdx) => (
                    <Fragment key={dIdx}>
                      <span
                        style={{
                          padding: "7px 0",
                          borderRadius: "8px",
                          background: d.f,
                          color: d.c,
                        }}
                      >
                        {d.n}
                      </span>
                    </Fragment>
                  ))}
                </div>
                <span className="btn" style={{ background: v.tinte, color: "#fff" }}>
                  {v.t.reservar}
                </span>
              </div>
            </div>
          </section>
          <section id="calculadora" style={{ background: "#F5F8F9", padding: "80px 0" }}>
            <div className="w g2">
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                <h2 className="h2">
                  {v.t.calA} <b>{v.t.calB}</b>
                </h2>
                <p style={{ margin: "0", lineHeight: "1.6", color: "#47606A" }}>
                  {v.t.comparacion}
                </p>
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    fontWeight: "600",
                  }}
                >
                  <span>
                    {v.t.resMes}
                    {": "}
                    {v.reservas}
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="30"
                    value={v.reservas}
                    onChange={v.cambiaReservas}
                    style={{ width: "100%", height: "44px", accentColor: "#05708A" }}
                  />
                </label>
                <label
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    fontWeight: "600",
                  }}
                >
                  <span>
                    {v.t.valRes}
                    {": "}
                    {v.valorTxt}
                  </span>
                  <input
                    type="range"
                    min="50000"
                    max="1500000"
                    step="50000"
                    value={v.valor}
                    onChange={v.cambiaValor}
                    style={{ width: "100%", height: "44px", accentColor: "#05708A" }}
                  />
                </label>
              </div>
              <div
                style={{
                  background: "#0B2A33",
                  color: "#fff",
                  borderRadius: "32px",
                  padding: "36px",
                }}
              >
                <div style={{ color: "#C3D5DA" }}>{v.t.dejarias}</div>
                <div style={{ fontSize: "54px", fontWeight: "800", color: "#22D3EE" }}>
                  {v.comision}
                </div>
                <div style={{ color: "#C3D5DA" }}>{v.t.porMes}</div>
                <div style={{ marginTop: "16px", fontSize: "14px", color: "#C3D5DA" }}>
                  {v.t.estim}
                </div>
              </div>
            </div>
          </section>
          <section
            id="planes"
            className="w"
            style={{ maxWidth: "1000px", paddingTop: "80px", paddingBottom: "56px" }}
          >
            <h2 className="h2" style={{ textAlign: "center", fontWeight: "800" }}>
              {v.t.preT}
            </h2>
            <p style={{ textAlign: "center", color: "#47606A", margin: "12px 0 40px" }}>
              {v.t.preS}
            </p>
            <div className="g2" style={{ gap: "24px", alignItems: "stretch" }}>
              <article
                style={{
                  position: "relative",
                  borderRadius: "28px",
                  padding: "32px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  background: "#fff",
                  color: "#0B2A33",
                  border: "1px solid #DCE6E9",
                }}
              >
                <h3 style={{ margin: "0", fontSize: "28px", fontWeight: "800" }}>{"Base"}</h3>
                <p style={{ margin: "0", color: "#5B7078" }}>{v.t.baseT}</p>
                <p style={{ margin: "20px 0 0" }}>
                  <span style={{ fontSize: "44px", fontWeight: "800" }}>{"$ 34.300"}</span>{" "}
                  {v.t.mes}
                </p>
                <p style={{ margin: "0", fontSize: "14px", color: "#5B7078" }}>
                  {v.t.off} <s>{"$ 49.000"}</s>
                </p>
                <ul
                  style={{
                    listStyle: "none",
                    margin: "20px 0 0",
                    padding: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    lineHeight: "1.45",
                  }}
                >
                  {v.t.base.map((i, iIdx) => (
                    <Fragment key={iIdx}>
                      <li style={{ display: "flex", gap: "10px" }}>
                        <span
                          aria-hidden="true"
                          style={{ color: "#22A6C3", fontWeight: "800", flex: "none" }}
                        >
                          {"✓"}
                        </span>
                        <span>{i}</span>
                      </li>
                    </Fragment>
                  ))}
                </ul>
                <div style={{ flex: "1" }} />
                <a
                  data-meta-lead="Probar plan Base"
                  href={planLinks.Base}
                  className="btn"
                  style={{ marginTop: "28px", background: "#0B2A33", color: "#fff" }}
                >
                  {v.t.empBase}
                </a>
              </article>
              <article
                style={{
                  position: "relative",
                  borderRadius: "28px",
                  padding: "32px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  background: "#0B2A33",
                  color: "#fff",
                  boxShadow: "0 30px 60px rgba(11,42,51,.25)",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: "-13px",
                    right: "24px",
                    background: "#22D3EE",
                    color: "#05333D",
                    borderRadius: "999px",
                    padding: "5px 14px",
                    fontSize: "13px",
                    fontWeight: "800",
                  }}
                >
                  {v.t.recom}
                </span>
                <h3 style={{ margin: "0", fontSize: "28px", fontWeight: "800" }}>{"Pro"}</h3>
                <p style={{ margin: "0", color: "#C3D5DA" }}>{v.t.proT}</p>
                <p style={{ margin: "20px 0 0" }}>
                  <span style={{ fontSize: "44px", fontWeight: "800" }}>{"$ 55.300"}</span>{" "}
                  {v.t.mes}
                </p>
                <p style={{ margin: "0", fontSize: "14px", color: "#C3D5DA" }}>
                  {v.t.off} <s>{"$ 79.000"}</s>
                </p>
                <ul
                  style={{
                    listStyle: "none",
                    margin: "20px 0 0",
                    padding: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    lineHeight: "1.45",
                  }}
                >
                  {v.t.pro.map((i, iIdx) => (
                    <Fragment key={iIdx}>
                      <li style={{ display: "flex", gap: "10px" }}>
                        <span
                          aria-hidden="true"
                          style={{ color: "#22A6C3", fontWeight: "800", flex: "none" }}
                        >
                          {"✓"}
                        </span>
                        <span>{i}</span>
                      </li>
                    </Fragment>
                  ))}
                </ul>
                <div style={{ flex: "1" }} />
                <a
                  data-meta-lead="Probar plan Pro"
                  href={planLinks.Pro}
                  className="btn"
                  style={{ marginTop: "28px", background: "#22D3EE", color: "#05333D" }}
                >
                  {v.t.empPro}
                </a>
              </article>
            </div>
            <p
              style={{
                margin: "32px auto 0",
                width: "fit-content",
                background: "#E6FBFE",
                color: "#075E6E",
                borderRadius: "999px",
                padding: "9px 20px",
                fontWeight: "600",
                fontSize: "14px",
                textAlign: "center",
              }}
            >
              {v.t.anual}
            </p>
            <p
              style={{
                margin: "14px 0 0",
                textAlign: "center",
                fontSize: "14px",
                color: "#5B7078",
              }}
            >
              {v.t.tarjeta}
            </p>
          </section>
          <section
            id="fundadores"
            style={{
              margin: "16px",
              background: "#F2FBFD",
              borderRadius: "40px",
              padding: "64px 0",
            }}
          >
            <div className="w">
              <h2
                className="h2"
                style={{ textAlign: "center", maxWidth: "760px", margin: "0 auto 28px" }}
              >
                {v.t.funT}
              </h2>
              {left !== null ? (
                <div style={{ maxWidth: "520px", margin: "0 auto 32px" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(10,1fr)",
                      gap: "6px",
                    }}
                  >
                    {v.cupos.map((c, cIdx) => (
                      <Fragment key={cIdx}>
                        <span style={{ height: "12px", borderRadius: "6px", background: c }} />
                      </Fragment>
                    ))}
                  </div>
                  <p style={{ textAlign: "center", fontWeight: "800", margin: "12px 0 0" }}>
                    {v.quedan}
                  </p>
                </div>
              ) : null}
              <div className="g4">
                {v.t.fund.map((f, fIdx) => (
                  <Fragment key={fIdx}>
                    <div style={{ background: "#fff", borderRadius: "22px", padding: "24px" }}>
                      <h3 style={{ margin: "0 0 8px", fontSize: "19px" }}>{f.t}</h3>
                      <p
                        style={{
                          margin: "0",
                          lineHeight: "1.55",
                          color: "#47606A",
                          fontSize: "15px",
                        }}
                      >
                        {f.d}
                      </p>
                    </div>
                  </Fragment>
                ))}
              </div>
              <div style={{ textAlign: "center", marginTop: "32px" }}>
                <a
                  data-meta-lead="Prueba - Fundadores"
                  href={founderLink}
                  className="btn"
                  style={{ background: "#22D3EE", color: "#05333D" }}
                >
                  {v.t.quieroF}
                  {" →"}
                </a>
              </div>
            </div>
          </section>
          <section
            id="preguntas"
            className="w"
            style={{ maxWidth: "800px", paddingTop: "72px", paddingBottom: "72px" }}
          >
            <h2 className="h2" style={{ marginBottom: "20px" }}>
              {v.t.faqT}
            </h2>
            {v.preguntas.map((p, pIdx) => (
              <Fragment key={pIdx}>
                <div style={{ borderBottom: "1px solid #E1EAEC" }}>
                  <button
                    onClick={p.abrir}
                    style={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "16px",
                      textAlign: "left",
                      background: "none",
                      border: "0",
                      padding: "20px 0",
                      font: "600 18px var(--nq-font)",
                      color: "#0B2A33",
                      cursor: "pointer",
                    }}
                  >
                    <span>{p.q}</span>
                    <span>{p.icono}</span>
                  </button>
                  <p
                    hidden={!p.abierto}
                    style={{ margin: "0 0 20px", lineHeight: "1.65", color: "#47606A" }}
                  >
                    {p.a}
                  </p>
                </div>
              </Fragment>
            ))}
          </section>
          <section
            id="demo"
            style={{
              margin: "16px",
              background: "#0B2A33",
              color: "#fff",
              borderRadius: "40px",
              padding: "72px 0",
            }}
          >
            <div className="w g2">
              <div>
                <h2 className="h2">
                  {v.t.demoA} <b>{v.t.demoB}</b>
                </h2>
                <p
                  style={{
                    margin: "16px 0 0",
                    fontSize: "18px",
                    lineHeight: "1.6",
                    color: "#C3D5DA",
                  }}
                >
                  {v.t.demoP}
                </p>
              </div>
              <div
                style={{
                  background: "#fff",
                  color: "#0B2A33",
                  borderRadius: "28px",
                  padding: "28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    fontSize: "13px",
                    fontWeight: "600",
                  }}
                >
                  <span style={{ color: v.c1 }}>{v.t.s1}</span>
                  <span>{"›"}</span>
                  <span style={{ color: v.c2 }}>{v.t.s2}</span>
                  <span>{"›"}</span>
                  <span style={{ color: v.c3 }}>{v.t.s3}</span>
                </div>
                {v.e1 ? (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <input
                        className="in"
                        aria-label={v.t.tuNombre}
                        placeholder={v.t.tuNombre}
                        value={v.persona}
                        onChange={v.cambiaPersona}
                      />
                      <input
                        className="in"
                        aria-label={v.t.nombre}
                        placeholder={v.t.nombre}
                        value={v.lugar}
                        onChange={v.cambiaLugar}
                      />
                      <div style={{ fontSize: "14px", fontWeight: "600" }}>{v.t.unid}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {v.opUnid.map((o, oIdx) => (
                          <Fragment key={oIdx}>
                            <button className={o.cls} onClick={o.elegir}>
                              {o.t}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
                {v.e2 ? (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "600" }}>{v.t.dia}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {v.opDias.map((o, oIdx) => (
                          <Fragment key={oIdx}>
                            <button className={o.cls} onClick={o.elegir}>
                              {o.t}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                      <div style={{ fontSize: "14px", fontWeight: "600" }}>{v.t.hora}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {v.opHoras.map((o, oIdx) => (
                          <Fragment key={oIdx}>
                            <button className={o.cls} onClick={o.elegir}>
                              {o.t}
                            </button>
                          </Fragment>
                        ))}
                      </div>
                    </div>
                  </>
                ) : null}
                {v.e3 ? (
                  <>
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <div style={{ fontWeight: "800", fontSize: "20px" }}>{v.t.resumen}</div>
                      <div
                        style={{
                          lineHeight: "1.6",
                          background: "#F5F8F9",
                          borderRadius: "14px",
                          padding: "16px",
                        }}
                      >
                        {v.resumenTxt}
                      </div>
                      <a
                        data-meta-lead="Demo"
                        href={v.wa}
                        target="_blank"
                        rel="noreferrer"
                        className="btn"
                        style={{ background: "#22D3EE", color: "#05333D" }}
                      >
                        {v.t.enviar}
                        {" →"}
                      </a>
                      <div style={{ fontSize: "13px", color: "#5B7078", textAlign: "center" }}>
                        {v.t.coord}
                      </div>
                    </div>
                  </>
                ) : null}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: "10px",
                    marginTop: "6px",
                  }}
                >
                  {v.hayAtras ? (
                    <>
                      <button className="pill" onClick={v.atras}>
                        {"← "}
                        {v.t.volver}
                      </button>
                    </>
                  ) : null}
                  <span />
                  {v.haySig ? (
                    <>
                      <button className="pill on" onClick={v.sig}>
                        {v.t.siguiente}
                        {" →"}
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </section>
          <section
            className="w"
            style={{ paddingTop: "56px", paddingBottom: "64px", textAlign: "center" }}
          >
            <h2 className="h2" style={{ fontWeight: "800", marginBottom: "24px" }}>
              {v.t.cierre}
            </h2>
            <a
              data-meta-lead="Prueba"
              href={founderLink}
              className="btn"
              style={{ background: "#22D3EE", color: "#05333D" }}
            >
              {v.t.probar}
              {" →"}
            </a>
          </section>
        </main>
        <footer style={{ background: "#061C23", color: "#fff", padding: "64px 0 32px" }}>
          <div className="w">
            <div
              className="g4"
              style={{
                gap: "32px",
                gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                  alignItems: "flex-start",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "21px",
                    fontWeight: "800",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Logo size={30} variant="claro" />
                  Nos Quedamos
                </div>
                <div style={{ fontSize: "14px", lineHeight: "1.6", color: "#A9C0C7" }}>
                  {v.t.fTag}
                </div>
                <a
                  href="#demo"
                  className="btn"
                  style={{
                    border: "1px solid #47606A",
                    color: "#fff",
                    padding: "11px 20px",
                    fontSize: "15px",
                  }}
                >
                  {v.t.demo}
                  {" →"}
                </a>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="k" style={{ color: "#22D3EE" }}>
                  {v.t.fExp}
                </div>
                {v.explorar.map(([href, label]) => (
                  <EnlacePie
                    key={href}
                    href={href}
                    style={{ color: "#E3EEF1", fontSize: "15px" }}
                  >
                    {label}
                  </EnlacePie>
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="k" style={{ color: "#22D3EE" }}>
                  {v.t.fRec}
                </div>
                {recursos
                  .filter((r) => r.enFooter)
                  .map((r) => (
                    <ResourceLink
                      key={r.href}
                      href={r.href}
                      style={{ color: "#E3EEF1", fontSize: "15px" }}
                    >
                      {r.label}
                    </ResourceLink>
                  ))}
                <MarketingExitLink
                  href="/alma-calma"
                  style={{ color: "#E3EEF1", fontSize: "15px" }}
                >
                  {v.ejemploReal}
                </MarketingExitLink>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="k" style={{ color: "#22D3EE" }}>
                  {v.t.fLeg}
                </div>
                {v.legal.map(([href, label]) => (
                  <a key={href} href={href} style={{ color: "#E3EEF1", fontSize: "15px" }}>
                    {label}
                  </a>
                ))}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="k" style={{ color: "#22D3EE" }}>
                  {v.t.fCon}
                </div>
                <a
                  href="https://wa.me/5493534139487"
                  style={{ color: "#E3EEF1", fontSize: "15px" }}
                >
                  {"WhatsApp +54 9 353 413-9487"}
                </a>
                <a
                  href="https://www.instagram.com/nosquedamos.app"
                  style={{ color: "#E3EEF1", fontSize: "15px" }}
                >
                  {"Instagram @nosquedamos.app"}
                </a>
              </div>
            </div>
            <div
              style={{
                borderTop: "1px solid #1B3A43",
                marginTop: "44px",
                paddingTop: "22px",
                fontSize: "13px",
                color: "#8FA9B1",
                textAlign: "center",
              }}
            >
              {v.t.hecho}
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}
