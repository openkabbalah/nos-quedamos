export type Summary = Partial<
  Record<
    "ubicacion" | "ingreso" | "salida" | "desde" | "hasta" | "total" | "saldo" | "codigo",
    string
  >
>
type Content = {
  propiedad?: string
  ubicacion?: string
  evento?: string
  saludo?: string
  texto?: string
  url?: string
  urlTexto?: string
  resumen?: Summary | null
}
function escape(value = "") {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function label(path: string, event: string) {
  if (path.startsWith("/visita/"))
    return event === "Reseña" ? "Dejar mi reseña" : "Hacer el check-in online"
  if (path.startsWith("/grupo/")) return "Ver presupuesto"
  if (path.startsWith("/espera/")) return "Consultar disponibilidad"
  if (path.startsWith("/regalo/")) return "Descargar voucher"
  if (path === "/panel") return "Abrir el panel"
  return "Ver detalles"
}

export function emailTemplate({
  propiedad = "",
  ubicacion = "",
  evento = "",
  saludo = "",
  texto = "",
  url = "",
  urlTexto = "",
  resumen,
}: Content) {
  const links = new Map<string, string>()
  function addLink(raw: string, title = "") {
    if (!/^https?:\/\//i.test(raw) || !URL.canParse(raw)) return false
    const target = new URL(raw)
    links.set(target.href, title || links.get(target.href) || label(target.pathname, evento))
    return true
  }
  addLink(url, urlTexto)
  const paragraphs = texto
    .replace(/https?:\/\/[^\s<>"']+/gi, (match) => {
      const raw = match.replace(/[.,;!?)]+$/, "")
      return addLink(raw) ? "" : match
    })
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(
      (line) =>
        line &&
        !(
          links.size &&
          /^(Check-in online|Dejá tu opinión en un minuto:|Descargá el voucher en|Revisá y aceptá tu presupuesto en)$/i.test(
            line,
          )
        ),
    )
    .map((line) => line.replace(/durante 2 horas en$/, "durante 2 horas."))
  if (!saludo && /^¡(Gracias|Hola)/.test(paragraphs[0] || ""))
    saludo = paragraphs.shift() || ""
  const s = resumen
  const card =
    s &&
    ["Confirmación", "Reserva recibida"].includes(evento) &&
    s.ingreso &&
    s.salida &&
    s.total &&
    s.saldo &&
    s.codigo
  const desde = s?.desde ? "desde las " + s.desde : ""
  const hasta = s?.hasta ? "hasta las " + s.hasta : ""
  const title = [evento, propiedad].filter(Boolean).join(" · ")
  const preheader = card
    ? title + " · Ingreso " + s.ingreso + " · Salida " + s.salida
    : [title, paragraphs[0] || saludo].filter(Boolean).join(" · ").slice(0, 150)
  const text = [
    title,
    ubicacion,
    saludo,
    ...paragraphs,
    card
      ? [
          "Ingreso " + s.ingreso + " " + desde,
          "Salida " + s.salida + " " + hasta,
          "Total " + s.total,
          "Saldo " + s.saldo,
          "Código de reserva " + s.codigo,
        ].join("\n")
      : "",
    ...[...links].map(([href, name]) => name + "\n" + href),
    "Reserva directa, sin comisiones, con Nos Quedamos",
  ]
    .filter(Boolean)
    .join("\n\n")
  const summary = card
    ? `<tr><td class="pad" style="padding:16px 36px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="box" style="background:#F0FBFD;border-radius:12px;">
<tr><td style="padding:22px 24px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td width="50%" valign="top" style="padding-bottom:16px;"><div class="mu" style="font:400 12px/1.4 Arial,sans-serif;color:#5F7A82;text-transform:uppercase;letter-spacing:1px;">Ingreso</div><div class="tx" style="font:700 16px/1.4 Arial,sans-serif;color:#0B2A33;">${escape(s.ingreso)}</div><div class="mu" style="font:400 14px/1.4 Arial,sans-serif;color:#44575E;">${escape(desde)}</div></td>
<td width="50%" valign="top" style="padding-bottom:16px;"><div class="mu" style="font:400 12px/1.4 Arial,sans-serif;color:#5F7A82;text-transform:uppercase;letter-spacing:1px;">Salida</div><div class="tx" style="font:700 16px/1.4 Arial,sans-serif;color:#0B2A33;">${escape(s.salida)}</div><div class="mu" style="font:400 14px/1.4 Arial,sans-serif;color:#44575E;">${escape(hasta)}</div></td></tr>
<tr><td colspan="2" style="border-top:1px solid #D5EEF3;padding-top:16px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td class="mu" style="font:400 15px/1.8 Arial,sans-serif;color:#44575E;">Total</td><td align="right" class="tx" style="font:700 15px/1.8 Arial,sans-serif;color:#0B2A33;">${escape(s.total)}</td></tr>
<tr><td class="mu" style="font:400 15px/1.8 Arial,sans-serif;color:#44575E;">Saldo a pagar al llegar</td><td align="right" class="tx" style="font:700 15px/1.8 Arial,sans-serif;color:#0B2A33;">${escape(s.saldo)}</td></tr>
<tr><td class="mu" style="font:400 13px/1.8 Arial,sans-serif;color:#5F7A82;">Código de reserva</td><td align="right" class="mu" style="font:400 13px/1.8 Arial,sans-serif;color:#5F7A82;">${escape(s.codigo)}</td></tr></table></td></tr></table></td></tr></table></td></tr>`
    : ""
  const buttons = [...links]
    .map(
      ([href, name]) => `<tr><td class="pad" align="center" style="padding:24px 36px 8px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#22D3EE" style="border-radius:12px;"><a href="${escape(href)}" style="display:inline-block;padding:15px 30px;font:700 16px/1 Arial,Helvetica,sans-serif;color:#05333D;text-decoration:none;">${escape(name)}</a></td></tr></table></td></tr>`,
    )
    .join("")
  const html = `<!DOCTYPE html>
<html lang="es-AR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${escape(title)}</title>
<style>@media (prefers-color-scheme: dark){.bg{background:#0B1A1F!important}.card{background:#112A31!important}.tx{color:#E6EEF1!important}.mu{color:#9FB5BC!important}.box{background:#0E3038!important}}@media (max-width:620px){.wrap{width:100%!important}.pad{padding:24px 20px!important}}</style></head>
<body class="bg" style="margin:0;padding:0;background:#F2F5F6;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#F2F5F6;">${escape(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" style="background:#F2F5F6;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="wrap card" style="width:100%;max-width:600px;table-layout:fixed;overflow-wrap:anywhere;background:#FFFFFF;border-radius:16px;overflow:hidden;">
<tr><td class="pad" style="background:#0B2A33;padding:30px 36px;">
<div style="font:700 12px/1 Arial,Helvetica,sans-serif;letter-spacing:2px;color:#22D3EE;text-transform:uppercase;">${escape(evento)}</div>
<div style="font:700 28px/1.2 Arial,Helvetica,sans-serif;color:#FFFFFF;padding-top:10px;">${escape(propiedad)}</div>
<div style="font:400 14px/1.4 Arial,Helvetica,sans-serif;color:#9FD8E3;padding-top:4px;">${escape(ubicacion)}</div></td></tr>
<tr><td class="pad" style="padding:32px 36px 8px;">
<div class="tx" style="font:700 22px/1.3 Arial,Helvetica,sans-serif;color:#0B2A33;">${escape(saludo)}</div>
${paragraphs.map((p) => `<div class="mu" style="font:400 16px/1.6 Arial,Helvetica,sans-serif;color:#44575E;padding-top:10px;">${escape(p)}</div>`).join("")}</td></tr>
${summary}
${buttons}
<tr><td height="24"></td></tr>
<tr><td style="border-top:1px solid #E6EEF1;padding:20px 36px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td valign="middle" style="padding-right:10px;"><img src="https://nosquedamos.com.ar/email/logo.png" width="28" height="26" alt="" style="display:block;border:0;"></td><td valign="middle" class="mu" style="font:400 12px/1.5 Arial,sans-serif;color:#7A8E94;">Reserva directa, sin comisiones, con <a href="https://nosquedamos.com.ar" style="color:#0095B3;text-decoration:none;">Nos Quedamos</a></td></tr></table></td></tr>
</table></td></tr></table></body></html>`
  return { html, text }
}
