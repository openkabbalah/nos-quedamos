import Link from "next/link"
import { Contacto, Legal, legalMeta } from "../legal"
const title = "Términos y condiciones del servicio"
export const metadata = legalMeta(
  "/terminos",
  title,
  "Consultá las condiciones de Nos Quedamos para alojamientos y huéspedes, la prueba de 15 días, los planes Base y Pro y cómo dar de baja el servicio.",
)
export default function Page() {
  return (
    <Legal title={title}>
      <p>
        Nos Quedamos es un motor de reservas directas para alojamientos, ofrecido por Fernando
        Daniel Raspo en Argentina. Si administrás un alojamiento, podés gestionar
        disponibilidad, tarifas y reservas. Si sos huésped, contratás la estadía directamente
        con el alojamiento.
      </p>
      <h2>Prueba gratuita y planes</h2>
      <p>
        La prueba gratuita dura 15 días desde el alta e incluye las funciones del plan Pro.
        Para continuar, elegí un plan y revisá el precio, el período y las condiciones antes de
        autorizar el pago.
      </p>
      <ul>
        <li>
          <strong>Base.</strong> Incluye el motor de reservas, el calendario y señas por
          transferencia.
        </li>
        <li>
          <strong>Pro.</strong> Suma cobros con tarjeta a través de Mercado Pago y
          sincronización de fechas por iCal con Airbnb y Booking. La actualización depende de
          cada canal y puede tener demoras.
        </li>
      </ul>
      <p>
        Consultá los{" "}
        <Link prefetch={false} href="/#planes">
          planes y precios vigentes
        </Link>
        . Nos Quedamos cobra un abono en pesos argentinos sin comisión por reserva. Los
        proveedores de pago pueden cobrar sus propias tarifas.
      </p>
      <h2>Reservas y responsabilidades</h2>
      <p>
        El alojamiento debe mantener actualizados precios, disponibilidad y políticas, cumplir
        las reservas y gestionar las señas, cancelaciones y devoluciones. Nos Quedamos brinda
        la herramienta y el soporte técnico.
      </p>
      <p>
        Si reservás, revisá el precio final, la seña, los horarios y la política de cancelación
        antes de confirmar. Ingresá datos correctos y contactá al alojamiento si necesitás
        cambiar tu estadía o pedir un reintegro.
      </p>
      <h2>Cuenta y uso aceptable</h2>
      <p>
        Protegé tu contraseña y asigná permisos solo a personas autorizadas. Usá fotos, datos
        de huéspedes y contactos que tengas derecho a utilizar. No envíes mensajes no
        solicitados, publiques información engañosa ni intentes acceder a cuentas ajenas o
        alterar el funcionamiento del servicio.
      </p>
      <p>
        Si preparás el perfil por WhatsApp, revisá los datos y las tarifas antes de publicar.
        Podés consultar nuestra{" "}
        <Link prefetch={false} href="/privacidad">
          política de privacidad
        </Link>
        .
      </p>
      <h2>Renovación y baja</h2>
      <p>
        Si autorizaste una suscripción mensual en Mercado Pago, el abono se renueva cada mes.
        Podés cancelar las próximas renovaciones desde Mercado Pago o escribirnos para
        gestionar la baja. Al vencer el período cubierto, el panel queda en modo consulta y la
        página de reservas se suspende siete días después.
      </p>
      <p>
        Las reservas ya tomadas siguen a cargo del alojamiento. Para solicitar la supresión de
        información personal, seguí las{" "}
        <Link prefetch={false} href="/eliminar-datos">
          instrucciones para eliminar datos
        </Link>
        . Estas condiciones respetan los derechos reconocidos por la legislación argentina
        aplicable.
      </p>
      <Contacto />
    </Legal>
  )
}
