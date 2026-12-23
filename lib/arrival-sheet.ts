import type { Detail } from "./panel"

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")
const pesos = (cents: bigint) =>
  "$ " + (cents / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".")
const day = (iso: string) => iso.split("-").reverse().join("/")

export function sheetValues(b: Detail) {
  const nights = (Date.parse(b.end) - Date.parse(b.start)) / 86400000
  const prices = b.units.flatMap((u) => u.prices).map(BigInt)
  const perNight = b.units.map((u) => u.prices).every((p) => p.length === nights)
  const lodging = prices.reduce((s, v) => s + v, 0n)
  const even = prices.every((v) => v === prices[0])
  const late = b.extras.filter((e) => /late/i.test(e.name))
  const paid = BigInt(b.paid)
  const address = [b.address, b.city, b.province, b.country === "Argentina" ? "" : b.country]
    .filter(Boolean)
    .join(", ")
  return {
    unit: b.units.map((u) => u.name).join(", "),
    people: String(b.adults + b.children) + (b.babies ? " + " + b.babies + " bebé(s)" : ""),
    start: day(b.start),
    end: day(b.end),
    nights: String(nights),
    rate:
      perNight && prices.length && nights > 0
        ? pesos(lodging / BigInt(nights)) + (even ? "" : " (promedio)")
        : "",
    late: late.length
      ? pesos(late.reduce((s, e) => s + BigInt(e.price) * BigInt(e.quantity), 0n))
      : "",
    total: pesos(BigInt(b.total)),
    deposit: paid > 0n ? pesos(paid) : "",
    balance: pesos(paid > 0n ? BigInt(b.balance) : BigInt(b.total)),
    name: b.name,
    document: b.dni ?? b.passport ?? "",
    address,
    phone: b.whatsapp ?? "",
  }
}

// Sin color propio, los de Nos Quedamos. El texto sobre el color se elige por contraste.
export function sheetColors(color?: string | null) {
  if (!color || !/^#[0-9a-f]{6}$/i.test(color))
    return { main: "#0B2A33", line: "#22D3EE", on: "#0B2A33" }
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
  const light = (r * 299 + g * 587 + b * 114) / 1000 > 150
  return { main: light ? "#1f2a22" : color, line: color, on: light ? "#111111" : "#ffffff" }
}

// Ficha de ingreso en media A4 vertical. Lo que no se sabe queda en línea para escribir a mano.
export function arrivalSheet(b: Detail, property: string) {
  const v = sheetValues(b)
  const c = sheetColors(b.color)
  const year = Number(b.start.slice(0, 4)) + (Number(b.start.slice(5, 7)) >= 7 ? 1 : 0)
  const cell = (label: string, value: string, extra = "") =>
    `<div class="cell ${extra}"><span>${label}</span><b>${escape(value)}</b></div>`
  const line = (label: string, value: string) =>
    `<div class="line"><span>${label}</span><b>${escape(value)}</b></div>`
  const logo = /^(https:\/\/|\/)/.test(b.logo ?? "") ? b.logo : ""
  return `<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>Ficha ${escape(v.name)}</title><style>
@page{size:A5 portrait;margin:8mm}
*{box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:10.5pt/1.3 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#1f2a22;width:132mm;height:193mm;margin:0 auto;display:flex;flex-direction:column}
header{text-align:center;padding-bottom:4mm;border-bottom:2px solid ${c.line}}
header img{display:block;margin:0 auto;max-height:22mm;max-width:60mm}
h1{font:600 19pt Georgia,"Times New Roman",serif;color:${c.main}}
header p{margin-top:2mm;font-size:8pt;letter-spacing:.22em;text-transform:uppercase;color:#6b746c}
h2{font:600 12pt Georgia,"Times New Roman",serif;color:${c.main};margin:5mm 0 2.5mm}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm}
.cell{background:#f4f2ec;background:color-mix(in srgb,${c.line} 8%,#fff);border-radius:2.5mm;padding:2.2mm 3mm;min-height:13.5mm}
.cell.wide{grid-column:span 2}
.cell.total{background:${c.line};color:${c.on}}.cell.total span{color:${c.on}}
span{display:block;font-size:7.5pt;letter-spacing:.09em;text-transform:uppercase;color:#6b746c}
b{display:block;margin-top:.6mm;font-size:12pt;overflow-wrap:anywhere}
.line{border-bottom:1px solid #b9beb6;min-height:12.5mm;padding:2mm 0 1mm}
footer{margin-top:auto;padding-top:2.5mm;border-top:1px solid #dcded7;text-align:center;font-size:8pt;color:#6b746c}
</style></head><body>
<header>${logo ? `<img src="${escape(logo)}" alt="${escape(property)}">` : `<h1>${escape(property)}</h1>`}<p>Ficha de ingreso · Temporada ${year}</p></header>
<h2>Tu estadía</h2>
<div class="grid">
${cell("Unidad", v.unit, "wide")}${cell("Pasajeros", v.people)}
${cell("Ingreso", v.start)}${cell("Salida", v.end)}${cell("Noches", v.nights)}
${cell("Tarifa por noche", v.rate, "wide")}${cell("Late check out", v.late)}
${cell("Total", v.total)}${cell("Seña", v.deposit)}${cell("Saldo", v.balance, "total")}
</div>
<h2>Datos del pasajero</h2>
${line("Nombre y apellido", v.name)}${line("DNI / Pasaporte", v.document)}${line("Domicilio", v.address)}${line("Celular", v.phone)}
<footer>Potenciado por nosquedamos.com.ar</footer>
</body></html>`
}

export function printSheet(html: string) {
  const win = window.open("", "_blank")
  if (!win) return false
  win.document.write(html)
  win.document.close()
  win.focus()
  const go = () => win.print()
  const image = win.document.querySelector("img")
  if (image && !image.complete) image.onload = image.onerror = go
  else win.setTimeout(go, 100)
  return true
}
