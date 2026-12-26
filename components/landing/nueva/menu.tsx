import { Fragment } from "react"

export type MenuKind = "producto" | "porque" | "recursos"

const M = {
  producto: {
    etiqueta: "PRODUCTO",
    tituloA: "Todo en",
    tituloB: "un solo lugar.",
    texto: "El sistema de reservas simple para cabañas y alojamientos.",
    tarjetas: [
      {
        t: "Reservas online",
        d: "Fechas libres, precio final y seña, con tu marca.",
        n: "24/7",
      },
      { t: "Gestión", d: "Calendario, tarifas, cupones, equipo e informes.", n: "" },
    ],
    lista: [
      { t: "Airbnb y Booking", d: "Calendarios sincronizados · Pro" },
      { t: "Mercado Pago", d: "Cobro con tarjeta y confirmación · Pro" },
      { t: "Dominio .com.ar", d: "Lo registramos por vos · Pro" },
      { t: "Asistente de WhatsApp para huéspedes", d: "Próximamente" },
    ],
    pie: "¿Querés ver una página real funcionando?",
    pieLink: "Mirá Alma Calma",
  },
  porque: {
    etiqueta: "¿POR QUÉ NOSOTROS?",
    tituloA: "Tus reservas,",
    tituloB: "tuyas.",
    texto: "Pagás un abono fijo y los datos de tus huéspedes quedan con vos.",
    tarjetas: [
      { t: "Sin comisiones", d: "Lo que cobrás de cada reserva directa es tuyo.", n: "0%" },
      {
        t: "Cómo empezar",
        d: "Lo cargamos con vos y lo probás con todo incluido.",
        n: "15 días gratis",
      },
      { t: "Caso de éxito", d: "Alma Calma, bungalows en Agua de Oro.", n: "" },
    ],
    lista: [],
    pie: "¿Cuánto se te va en comisiones? Calculalo en un minuto.",
    pieLink: "Abrir calculadora",
  },
  recursos: {
    etiqueta: "RECURSOS",
    tituloA: "Aprendé a",
    tituloB: "recibir directo.",
    texto: "Guías y respuestas para vender sin intermediarios.",
    tarjetas: [],
    lista: [
      { t: "Guía de uso", d: "Paso a paso de cada función" },
      { t: "Reservas para cabañas", d: "Cómo funciona" },
      { t: "Sin comisiones", d: "Cuánto cambia tu cuenta" },
      { t: "Sincronizar Airbnb y Booking", d: "Sin sobreventas" },
    ],
    pie: "¿No encontrás lo que buscás?",
    pieLink: "Hablar por WhatsApp",
  },
}
const EN = {
  producto: {
    etiqueta: "PRODUCT",
    tituloA: "Everything in",
    tituloB: "one place.",
    texto: "The simple booking system for cabins and lodgings.",
    tarjetas: [
      {
        t: "Online bookings",
        d: "Open dates, final price and deposit, under your brand.",
        n: "24/7",
      },
      { t: "Management", d: "Calendar, rates, coupons, team and reports.", n: "" },
    ],
    lista: [
      { t: "Airbnb and Booking", d: "Synced calendars · Pro" },
      { t: "Mercado Pago", d: "Card payments and confirmation · Pro" },
      { t: ".com.ar domain", d: "We register it for you · Pro" },
      { t: "WhatsApp assistant for guests", d: "Coming soon" },
    ],
    pie: "Want to see a real page working?",
    pieLink: "See Alma Calma",
  },
  porque: {
    etiqueta: "WHY US?",
    tituloA: "Your bookings,",
    tituloB: "yours.",
    texto: "You pay a flat fee and your guest data stays with you.",
    tarjetas: [
      {
        t: "No commissions",
        d: "What you collect from each direct booking is yours.",
        n: "0%",
      },
      {
        t: "Getting started",
        d: "We set it up with you, with everything included.",
        n: "15 days free",
      },
      { t: "Success story", d: "Alma Calma, bungalows in Agua de Oro.", n: "" },
    ],
    lista: [],
    pie: "How much goes to commissions? Find out in a minute.",
    pieLink: "Open calculator",
  },
  recursos: {
    etiqueta: "RESOURCES",
    tituloA: "Learn to get",
    tituloB: "booked direct.",
    texto: "Guides and answers to sell without middlemen.",
    tarjetas: [],
    lista: [
      { t: "User guide", d: "Every feature step by step" },
      { t: "Bookings for cabins", d: "How it works" },
      { t: "No commissions", d: "How your numbers change" },
      { t: "Sync Airbnb and Booking", d: "No double bookings" },
    ],
    pie: "Cannot find what you need?",
    pieLink: "Chat on WhatsApp",
  },
}

const HREF: Record<MenuKind, { tarjetas: string[]; lista: string[]; pie: string }> = {
  producto: {
    tarjetas: ["#funciones", "#funciones"],
    lista: [
      "/sincronizar-airbnb-booking",
      "/motor-de-reservas-mercado-pago",
      "#planes",
      "#canales",
    ],
    pie: "/alma-calma",
  },
  porque: {
    tarjetas: ["/motor-de-reservas-sin-comisiones", "#como", "/casos-de-exito/alma-calma"],
    lista: [],
    pie: "#calculadora",
  },
  recursos: {
    tarjetas: [],
    lista: [
      "/guia",
      "/motor-de-reservas-para-cabanas",
      "/motor-de-reservas-sin-comisiones",
      "/sincronizar-airbnb-booking",
    ],
    pie: "",
  },
}

export function Menu({
  kind,
  lang,
  whatsapp,
  inicio = false,
}: {
  kind: MenuKind
  lang: "es" | "en"
  whatsapp: string
  inicio?: boolean
}) {
  const a = (h: string) => (!inicio && h.startsWith("#") ? "/" + h : h)
  const base = lang === "en" ? EN[kind] : M[kind]
  const v = {
    ...base,
    mas: lang === "en" ? "Learn more →" : "Conocer más →",
    hayLista: base.lista.length > 0,
  }
  return (
    <div
      style={{
        fontFamily: "var(--nq-font)",
        color: "#0B2A33",
        background: "#fff",
        border: "1px solid #E1EAEC",
        borderRadius: "24px",
        overflow: "hidden",
        boxShadow: "0 30px 70px rgba(11,42,51,0.16)",
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap" }}>
        <div
          style={{
            flex: "1 1 240px",
            maxWidth: "300px",
            background: "#F5F8F9",
            padding: "32px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div
            style={{
              fontSize: "12px",
              fontWeight: "600",
              letterSpacing: "0.18em",
              color: "#05708A",
            }}
          >
            {v.etiqueta}
          </div>
          <div style={{ fontSize: "28px", lineHeight: "1.2", fontWeight: "300" }}>
            {v.tituloA} <span style={{ fontWeight: "800" }}>{v.tituloB}</span>
          </div>
          <div style={{ fontSize: "14px", lineHeight: "1.6", color: "#47606A" }}>
            {v.texto}
          </div>
        </div>
        <div
          style={{
            flex: "999 1 560px",
            padding: "28px",
            display: "flex",
            flexWrap: "wrap",
            gap: "16px",
            alignContent: "flex-start",
          }}
        >
          {v.tarjetas.map((c, cIdx) => (
            <Fragment key={cIdx}>
              <div
                style={{
                  flex: "1 1 220px",
                  background: "#EAF9FC",
                  borderRadius: "20px",
                  padding: "24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <div style={{ fontSize: "18px", fontWeight: "600" }}>{c.t}</div>
                <div style={{ fontSize: "14px", lineHeight: "1.6", color: "#47606A" }}>
                  {c.d}
                </div>
                <div style={{ fontSize: "26px", fontWeight: "800", color: "#05708A" }}>
                  {c.n}
                </div>
                <a
                  href={a(HREF[kind].tarjetas[cIdx])}
                  style={{ fontSize: "14px", fontWeight: "600" }}
                >
                  {v.mas}
                </a>
              </div>
            </Fragment>
          ))}
          {v.hayLista ? (
            <>
              <div
                style={{
                  flex: "1 1 260px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                {v.lista.map((l, lIdx) => (
                  <Fragment key={lIdx}>
                    <a
                      href={a(HREF[kind].lista[lIdx])}
                      style={{ display: "block", color: "#0B2A33" }}
                    >
                      <div style={{ fontSize: "15px", fontWeight: "600" }}>{l.t}</div>
                      <div style={{ fontSize: "13px", color: "#47606A" }}>{l.d}</div>
                    </a>
                  </Fragment>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>
      <div
        style={{
          background: "#0B2A33",
          color: "#fff",
          padding: "18px 32px",
          display: "flex",
          flexWrap: "wrap",
          gap: "12px",
          justifyContent: "space-between",
          fontSize: "14px",
        }}
      >
        <span>{v.pie}</span>
        <a
          href={a(HREF[kind].pie || whatsapp)}
          style={{ color: "#22D3EE", fontWeight: "600" }}
        >
          {v.pieLink}
          {" →"}
        </a>
      </div>
    </div>
  )
}
