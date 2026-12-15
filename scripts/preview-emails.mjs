import { mkdtempSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { emailTemplate } from "../supabase/functions/payments/email-template.ts"

const output = mkdtempSync(join(tmpdir(), "correos-"))
const events = {
  Confirmación:
    "¡Gracias, Ana! Confirmamos tu reserva. Te esperamos con todo listo.\nCheck-in online https://example.test/visita/1",
  "Reserva recibida": "Recibimos tu reserva. Para confirmarla, transferí la seña.",
  Recordatorio:
    "Faltan 3 días para tu llegada.\nCheck-in online https://example.test/visita/1",
  Llegada: "¡Te esperamos hoy a las 13:00!",
  Reseña:
    "¿Nos contás cómo fue tu estadía?\nDejá tu opinión en un minuto: https://example.test/visita/2",
  Cancelación: "Se canceló tu reserva.",
  "Transferencia declarada":
    "Verificá el ingreso en tu cuenta antes de confirmar.\nhttps://example.test/panel",
  "Devolución pendiente":
    "Revisá la operación y gestioná la devolución.\nhttps://example.test/panel",
  "Tu regalo": "Descargá el voucher en https://example.test/regalo/1",
  "Se liberó lugar":
    "Consultá disponibilidad durante 2 horas en https://example.test/espera/1",
  "Presupuesto de grupo": "Revisá y aceptá tu presupuesto en https://example.test/grupo/1",
  "Nueva reseña": "5/5 · Excelente atención.",
  "Resumen semanal": "Esta semana recibiste 8 reservas.",
  "Comentario privado": "Gracias por la atención.",
}
for (const [evento, texto] of Object.entries(events)) {
  const { html } = emailTemplate({
    evento,
    texto,
    propiedad: "Posada de ejemplo",
    ubicacion: "Sierras de Córdoba",
    resumen: {
      ingreso: "13/12/2026",
      salida: "20/12/2026",
      desde: "13:00",
      hasta: "11:00",
      total: "$ 756.000",
      saldo: "$ 604.800",
      codigo: "DEMO123",
    },
  })
  writeFileSync(join(output, evento + ".html"), html)
}
console.log(output)
