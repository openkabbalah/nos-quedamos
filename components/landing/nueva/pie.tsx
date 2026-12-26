"use client"

import { Logo } from "@/components/logo"
import { MarketingExitLink, recursos, ResourceLink } from "@/components/landing/site"
import textos from "./textos.json"
import "./landing.css"

// Las páginas de contenido navegan sin recargar; panel y anclas, con documento normal.
function EnlacePie(props: React.ComponentPropsWithoutRef<"a"> & { href: string }) {
  return props.href.includes("#") || props.href === "/panel" ? (
    <MarketingExitLink {...props} />
  ) : (
    <ResourceLink {...props} />
  )
}

export function Pie({
  lang = "es",
  inicio = false,
}: {
  lang?: "es" | "en"
  inicio?: boolean
}) {
  const t = textos[lang]
  const es = lang === "es"
  const a = (h: string) => (inicio ? h : "/" + h)
  const explorar: [string, string][] = [
    [a("#como"), es ? "Cómo funciona" : "How it works"],
    [a("#funciones"), es ? "Funciones" : "Features"],
    [a("#planes"), es ? "Precios" : "Pricing"],
    [a("#fundadores"), es ? "Fundadores" : "Founders"],
    ["/casos-de-exito", es ? "Casos de éxito" : "Success stories"],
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
  return (
    <div className="nq">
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
                {t.fTag}
              </div>
              <a
                href={inicio ? "#demo" : "/#demo"}
                className="btn"
                style={{
                  border: "1px solid #47606A",
                  color: "#fff",
                  padding: "11px 20px",
                  fontSize: "15px",
                }}
              >
                {t.demo}
                {" →"}
              </a>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="k" style={{ color: "#22D3EE" }}>
                {t.fExp}
              </div>
              {explorar.map(([href, label]) => (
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
                {t.fRec}
              </div>
              {recursos
                .filter((r) => r.enFooter && !explorar.some(([href]) => href === r.href))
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
                {es ? "Ejemplo real: Alma Calma" : "Live example: Alma Calma"}
              </MarketingExitLink>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="k" style={{ color: "#22D3EE" }}>
                {t.fLeg}
              </div>
              {legal.map(([href, label]) => (
                <a key={href} href={href} style={{ color: "#E3EEF1", fontSize: "15px" }}>
                  {label}
                </a>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div className="k" style={{ color: "#22D3EE" }}>
                {t.fCon}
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
            {t.hecho}
          </div>
        </div>
      </footer>
    </div>
  )
}
