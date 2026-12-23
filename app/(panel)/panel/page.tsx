import { contactoWhatsApp } from "@/lib/contacto"
import { PanelStart } from "@/components/panel/start"

// Clave pública de las notificaciones. Al compilar no están las variables de wrangler.jsonc.
const vapid =
  process.env.VAPID_PUBLIC_KEY ??
  "BBnXRPW5X5-vXRXeEXGm5EuYVB3BY3n4EOkzMvNOHKsg0ovV1fblw9JNQEfDycO-HwggipF3WEufdLnqePlB5Ls"

export const dynamic = "force-static"

export default function Page() {
  return <PanelStart whatsapp={contactoWhatsApp} vapid={vapid} />
}
