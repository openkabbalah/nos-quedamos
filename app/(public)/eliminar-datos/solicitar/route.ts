import { backend } from "@/lib/booking-server"
import { contactoEmail } from "@/lib/contacto"

export async function POST(request: Request) {
  const volver = (estado: string) =>
    new Response(null, {
      status: 303,
      headers: { Location: "/eliminar-datos#" + estado, "Cache-Control": "no-store" },
    })
  if (
    request.headers.get("sec-fetch-site") === "cross-site" ||
    request.headers.get("content-type")?.split(";")[0] !==
      "application/x-www-form-urlencoded" ||
    Number(request.headers.get("content-length")) > 2048
  )
    return volver("error")
  try {
    const form = await request.formData()
    const email = String(form.get("email") ?? "").trim()
    if (
      form.get("website") ||
      email.length > 254 ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(email) ||
      email.split("@").length !== 2
    )
      return volver("error")
    const db = backend()
    const { data: id, error } = await db.rpc("solicitar_baja", { correo: email })
    if (error) return volver("error")
    if (!id) return volver("recibida")
    try {
      const key = process.env.RESEND_API_KEY,
        from = process.env.RESEND_FROM
      if (!key || !from) return volver("sin-aviso")
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: "Bearer " + key,
          "Idempotency-Key": "baja-" + id,
        },
        body: JSON.stringify({
          from,
          to: [contactoEmail],
          subject: "Solicitud de eliminación de datos · Nos Quedamos",
          text:
            "Revisá la solicitud " +
            id +
            " en solicitudes_baja. Verificá la identidad antes de actuar y aplicá el plazo legal correspondiente.",
        }),
        signal: AbortSignal.timeout(8000),
      })
      if (!response.ok) return volver("sin-aviso")
      await db
        .from("solicitudes_baja")
        .update({ avisada_at: new Date().toISOString() })
        .eq("id", id)
      return volver("recibida")
    } catch {
      return volver("sin-aviso")
    }
  } catch {
    return volver("error")
  }
}
