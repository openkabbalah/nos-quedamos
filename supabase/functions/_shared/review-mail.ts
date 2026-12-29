import { sendNotice } from "./mail.ts"

// Una clave por transición, incluso cuando se vuelve a enviar un aviso corregido.
export async function reviewMail(
  env: (name: string) => string | undefined,
  subject = "Aviso gratuito pendiente de revisión",
  text = "Hay un aviso gratuito para revisar en https://nosquedamos.com.ar/admin/avisos",
) {
  try {
    const to = env("FER_EMAIL")?.trim()
    if (!to) throw Error()
    await sendNotice(
      env,
      {
        id: crypto.randomUUID(),
        purpose: "aviso",
        to,
        subject,
        text,
      },
      5000,
    )
  } catch {
    console.warn("Publicación pendiente guardada. No se pudo notificar a moderación.")
  }
}
