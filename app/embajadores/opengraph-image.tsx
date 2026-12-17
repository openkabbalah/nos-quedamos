import { ImageResponse } from "next/og"
import { commissionPercent } from "@/lib/ambassadors"

export const alt = "Programa de embajadores de Nos Quedamos"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "#0B2A33",
        color: "white",
        padding: 80,
        justifyContent: "space-between",
      }}
    >
      <div style={{ fontSize: 40, color: "#22D3EE" }}>
        Nos Quedamos · Programa de embajadores
      </div>
      <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.1 }}>
        Recomendá Nos Quedamos a alojamientos
      </div>
      <div style={{ display: "flex", alignItems: "center", fontSize: 42 }}>
        <span
          style={{
            background: "#22D3EE",
            borderRadius: 65,
            color: "#05333D",
            padding: "15px 38px",
            marginRight: 24,
            fontWeight: 700,
          }}
        >
          {commissionPercent}%
        </span>
        de comisión por cada abono que paguen
      </div>
    </div>,
    size,
  )
}
