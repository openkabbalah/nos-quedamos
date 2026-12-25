import Image from "next/image"
import textos from "./textos-celular.json"

// Celular animado: elegir fechas, ver el precio, dejar la seña, reserva confirmada.
export function Hero({ lang }: { lang: "es" | "en" }) {
  const h = textos[lang]
  return (
    <div
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "18px" }}
    >
      <div
        style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "18px" }}
      >
        <div className="tel">
          <div
            style={{
              height: "100%",
              borderRadius: "41px",
              overflow: "hidden",
              background: "#fff",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                background: "#2f6f80",
                color: "#fff",
                padding: "26px 18px 14px",
                fontWeight: "800",
                fontSize: "19px",
              }}
            >
              {h.lugar}
              <div style={{ fontSize: "11px", fontWeight: "400", opacity: ".85" }}>
                {"nosquedamos.com.ar/tu-nombre"}
              </div>
            </div>
            <Image
              src="/alma-calma/p153.jpg"
              width={700}
              height={400}
              alt={h.alt}
              priority
              style={{ width: "100%", height: "170px", objectFit: "cover", display: "block" }}
            />
            <div style={{ position: "relative", flex: "1" }}>
              <div className="scr">
                <b>{h.f}</b>
                <div
                  style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "5px" }}
                >
                  <span className="day">{"5"}</span>
                  <span className="day">{"6"}</span>
                  <span className="day">{"7"}</span>
                  <span className="day">{"8"}</span>
                  <span className="day sel">{"9"}</span>
                  <span className="day sel">{"10"}</span>
                  <span className="day sel">{"11"}</span>
                  <span className="day">{"12"}</span>
                  <span className="day">{"13"}</span>
                  <span className="day">{"14"}</span>
                  <span className="day">{"15"}</span>
                  <span className="day">{"16"}</span>
                  <span className="day">{"17"}</span>
                  <span className="day">{"18"}</span>
                </div>
                <div className="bt">{h.ver}</div>
              </div>
              <div className="scr d2">
                <b>{h.res}</b>
                <div style={{ color: "#47606A", fontSize: "14px" }}>{h.noc}</div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#F5F8F9",
                    borderRadius: "12px",
                    padding: "12px 14px",
                  }}
                >
                  <span>{h.tot}</span>
                  <b>{"$ 180.000"}</b>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    background: "#F5F8F9",
                    borderRadius: "12px",
                    padding: "12px 14px",
                  }}
                >
                  <span>{h.sena}</span>
                  <b>{"$ 54.000"}</b>
                </div>
              </div>
              <div className="scr d3">
                <b>
                  {h.sena}
                  {": $ 54.000"}
                </b>
                <div style={{ color: "#47606A", fontSize: "14px" }}>{h.mp}</div>
                <div className="bt">{h.pagar}</div>
              </div>
              <div className="scr d4" style={{ alignItems: "center", textAlign: "center" }}>
                <span
                  style={{
                    width: "72px",
                    height: "72px",
                    borderRadius: "50%",
                    background: "#1FA855",
                    color: "#fff",
                    fontSize: "38px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {"✓"}
                </span>
                <b style={{ fontSize: "19px" }}>{h.ok}</b>
                <div style={{ color: "#47606A", fontSize: "14px" }}>{h.okd}</div>
              </div>
            </div>
          </div>
        </div>
        <div
          style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "8px" }}
        >
          <div
            className="paso "
            style={{
              border: "1px solid #DCE6E9",
              borderRadius: "999px",
              padding: "9px 14px",
              fontWeight: "600",
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
          >
            {h.p1}
          </div>
          <div
            className="paso d2"
            style={{
              border: "1px solid #DCE6E9",
              borderRadius: "999px",
              padding: "9px 14px",
              fontWeight: "600",
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
          >
            {h.p2}
          </div>
          <div
            className="paso d3"
            style={{
              border: "1px solid #DCE6E9",
              borderRadius: "999px",
              padding: "9px 14px",
              fontWeight: "600",
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
          >
            {h.p3}
          </div>
          <div
            className="paso d4"
            style={{
              border: "1px solid #DCE6E9",
              borderRadius: "999px",
              padding: "9px 14px",
              fontWeight: "600",
              fontSize: "13px",
              whiteSpace: "nowrap",
            }}
          >
            {h.p4}
          </div>
        </div>
      </div>
    </div>
  )
}
