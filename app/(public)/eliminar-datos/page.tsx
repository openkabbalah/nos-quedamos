import Link from "next/link"
import { Contacto, Legal, legalMeta } from "../legal"
const title = "Cómo eliminar tus datos"
export const metadata = legalMeta(
  "/eliminar-datos",
  title,
  "Pedí la eliminación de tus datos de Nos Quedamos y WhatsApp por correo, por WhatsApp o con el formulario. Consultá los plazos y cómo verificamos tu pedido.",
)
export default function Page() {
  return (
    <Legal title={title}>
      <p>
        Podés pedirle a Fernando Daniel Raspo, responsable de Nos Quedamos en Argentina, que
        elimine tus datos personales. El trámite es gratuito y no necesitás iniciar sesión.
      </p>
      <h2>1. Elegí un canal</h2>
      <p>
        Escribinos desde el WhatsApp o el correo que usaste para contactarnos. Indicá qué
        querés eliminar, por ejemplo tu conversación con el bot, las fotos del perfil o los
        datos de una reserva. Si reservaste, mencioná el alojamiento para que podamos coordinar
        el pedido.
      </p>
      <Contacto baja />
      <p>
        También podés iniciar el pedido con este formulario. Solo usaremos tu correo para
        identificar la solicitud, verificarla y responderte.
      </p>
      <form
        action="/eliminar-datos/solicitar"
        method="post"
        className="space-y-4 rounded-2xl border p-5"
      >
        <label className="block font-semibold">
          Tu correo electrónico
          <input
            className="mt-2 block w-full min-w-0 rounded-xl border px-3 py-2 font-normal"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
          />
        </label>
        <input
          type="text"
          hidden
          tabIndex={-1}
          autoComplete="off"
          name="website"
          aria-label="Dejar vacío"
        />
        <button
          className="min-h-11 cursor-pointer rounded-full bg-primary px-5 py-3 font-semibold text-[var(--nq-on-primary)]"
          type="submit"
        >
          Solicitar eliminación
        </button>
        <p
          className="hidden scroll-mt-12 rounded-xl bg-cyan-50 p-3 target:block"
          id="recibida"
          role="status"
        >
          Recibimos tu pedido. Si ya tenías uno pendiente, seguimos con el mismo. Te vamos a
          contactar para verificarlo.
        </p>
        <p
          className="hidden scroll-mt-12 rounded-xl bg-amber-50 p-3 target:block"
          id="sin-aviso"
          role="alert"
        >
          Guardamos tu solicitud, pero falló el aviso a soporte. Escribinos por WhatsApp o
          correo para hacer el seguimiento.
        </p>
        <p
          className="hidden scroll-mt-12 rounded-xl bg-amber-50 p-3 target:block"
          id="error"
          role="alert"
        >
          No pudimos registrar el pedido. Revisá tu correo o usá los canales de arriba.
        </p>
      </form>
      <h2>2. Confirmá tu identidad</h2>
      <p>
        Antes de borrar datos, te vamos a pedir que confirmes la solicitud por el canal
        asociado. No envíes contraseñas, códigos de verificación ni datos de tarjeta. Si solo
        querés dejar de recibir mensajes del bot, respondé <strong>BAJA</strong> en WhatsApp.
      </p>
      <h2>3. Recibí la respuesta</h2>
      <p>
        Te respondemos en un plazo máximo de <strong>30 días</strong>. Cuando corresponda un
        plazo legal más breve, lo respetamos. La Ley 25.326 establece cinco días hábiles para
        la rectificación, actualización o supresión y diez días corridos para responder un
        pedido de acceso.
      </p>
      <p>
        Te vamos a informar qué datos eliminamos y si debemos conservar algún registro por una
        obligación legal o para proteger derechos de terceros. Eliminar datos no cancela una
        reserva ni un abono. Consultá la{" "}
        <Link prefetch={false} href="/privacidad">
          política de privacidad
        </Link>{" "}
        y los{" "}
        <Link prefetch={false} href="/terminos">
          términos del servicio
        </Link>
        .
      </p>
    </Legal>
  )
}
