import Link from "next/link"
import { Contacto, Legal, legalMeta } from "../legal"
const title = "Política de privacidad"
export const metadata = legalMeta(
  "/privacidad",
  title,
  "Conocé cómo Nos Quedamos usa los datos de consultas por WhatsApp, alojamientos, reservas y pagos, y cómo ejercer tus derechos en Argentina.",
)
export default function Page() {
  return (
    <Legal title={title}>
      <p>
        Fernando Daniel Raspo, en Argentina, es el responsable del tratamiento de los datos que
        recibe Nos Quedamos en nosquedamos.com.ar para atender consultas, administrar cuentas y
        prestar el servicio.
      </p>
      <p>
        Si reservás una estadía, el alojamiento administra los datos de sus huéspedes. Nos
        Quedamos procesa esa información por cuenta del alojamiento. Podés contactarlo
        directamente o escribirnos para que canalicemos tu pedido.
      </p>
      <Contacto />
      <h2>Avisos de disponibilidad</h2>
      <p>
        Si pedís que te avisemos cuando haya lugar, usamos tu nombre, email, fechas y grupo
        solo para ese pedido. El dueño ve cantidades por fecha, sin tus datos. Te enviamos como
        máximo un correo. El aviso vence el día de llegada y podés cancelarlo antes con el
        enlace de baja que te damos al activarlo.
      </p>
      <h2>Avisos gratuitos</h2>
      <p>
        Si enviás un aviso, guardamos tu email en privado y registramos la fecha y versión de
        tus permisos. Con tu autorización publicamos los datos del alojamiento, ubicación,
        fotos y WhatsApp después de revisarlos. Las fotos tienen enlaces públicos desde la
        carga. Recibir novedades es opcional. Podés corregir el aviso, retirar ese permiso o
        darlo de baja desde tu enlace privado. Para pedir la eliminación de los datos,
        contactanos.
      </p>
      <p>
        Para limitar envíos abusivos usamos huellas de IP y teléfono. Para estimar consultas
        usamos una cookie aleatoria de 31 días. Contamos un clic por navegador, aviso y mes,
        sin guardar los datos de contacto del visitante ni leer sus mensajes.
      </p>
      <h2>Qué datos usamos y para qué</h2>
      <ul>
        <li>
          <strong>Contacto y cuenta.</strong> Usamos tu nombre, correo y teléfono para
          responderte, gestionar la prueba, validar el acceso, brindar soporte y facturar el
          abono.
        </li>
        <li>
          <strong>WhatsApp.</strong> Registramos mensajes, identificadores, fechas y archivos
          que compartís para seguir la conversación, evitar respuestas duplicadas y derivarte
          al equipo. Un asistente de inteligencia artificial puede interpretar tu consulta.
          Podés pedir hablar con una persona.
        </li>
        <li>
          <strong>Alojamiento.</strong> Con tu autorización usamos el nombre comercial,
          ubicación, fotos, unidades, tarifas, servicios y políticas para preparar el perfil.
          El borrador que armás por WhatsApp requiere tu confirmación para publicarse. Las
          fotos alojadas con enlaces públicos pueden verse si alguien tiene el enlace.
        </li>
        <li>
          <strong>Reservas y check-in.</strong> Para gestionar la estadía y enviarte avisos
          usamos tus datos de contacto, fechas, acompañantes y preferencias. Según el
          alojamiento, el ingreso puede incluir documentación, patente, firma y datos sobre
          alergias que decidas informar. Si el alojamiento lo pide para facturar, también tu
          documento y domicilio.
        </li>
        <li>
          <strong>Pagos.</strong> Registramos importes, estado, referencias de pago y
          comprobantes de transferencia. Mercado Pago procesa los pagos con tarjeta. Nos
          Quedamos no guarda los datos de tu tarjeta.
        </li>
        <li>
          <strong>Uso del sitio.</strong> Usamos cookies de sesión, almacenamiento local y
          registros técnicos para mantener el acceso y detectar errores. En las páginas
          comerciales podemos medir visitas y campañas con herramientas de Google.
        </li>
      </ul>
      <p>
        Usamos el Pixel de Meta en las páginas de marketing para medir anuncios y mostrarte
        publicidad. Meta recibe eventos de visitas, clics en WhatsApp y solicitudes de alta de
        prueba. También enviamos esos eventos desde el servidor, junto con tu dirección IP,
        información del navegador y los identificadores de cookies de Meta disponibles. Cuando
        pedís la prueba, enviamos tu correo y teléfono transformados con un hash SHA-256 para
        que Meta pueda asociar el evento. Nunca enviamos datos de pago ni de reservas a Meta.
        Podés oponerte a la publicidad personalizada desde la{" "}
        <a href="https://www.facebook.com/adpreferences/">configuración de anuncios de Meta</a>
        .
      </p>
      <h2>Quiénes reciben información</h2>
      <p>
        Compartimos los datos necesarios con el alojamiento correspondiente y con proveedores
        que intervienen en el servicio. Supabase gestiona la base de datos, la autenticación y
        los archivos. Cloudflare aloja y protege el sitio. Mercado Pago procesa pagos. Usamos
        un proveedor de correo para enviar avisos y confirmaciones.
      </p>
      <p>
        Meta y WhatsApp gestionan la mensajería. Para interpretar consultas y extraer datos del
        perfil, podemos enviar el mensaje a Anthropic, proveedor de inteligencia artificial.
        Sentry recibe diagnósticos técnicos. Algunos proveedores pueden procesar información
        fuera de Argentina.
      </p>
      <h2>Cuánto tiempo conservamos los datos</h2>
      <p>
        Conservamos las consultas mientras haga falta para atenderlas y los datos de cuenta y
        reservas mientras sean necesarios para prestar el servicio. Después los eliminamos o
        anonimizamos, salvo que debamos conservar registros por obligaciones legales,
        contables, seguridad o reclamos pendientes. Podemos conservar el dato mínimo de una
        baja para respetarla.
      </p>
      <h2>Cómo dejar de recibir mensajes</h2>
      <p>
        Respondé <strong>BAJA</strong> en WhatsApp para detener los mensajes del bot. Para
        dejar de recibir comunicaciones comerciales por correo, escribinos desde tu dirección.
        Esto no cancela una reserva ni reemplaza un pedido de eliminación.
      </p>
      <h2>Tus derechos en Argentina</h2>
      <p>
        La Ley 25.326 te permite acceder a tus datos, corregirlos y solicitar su supresión.
        Podés ejercer el derecho de acceso en forma gratuita cada seis meses, salvo que
        acredites un interés legítimo para hacerlo antes.
      </p>
      <p>
        Escribinos por los canales de arriba o consultá{" "}
        <Link prefetch={false} href="/eliminar-datos">
          cómo pedir la eliminación de datos
        </Link>
        . Podemos solicitarte información mínima para confirmar tu identidad.
      </p>
      <p>
        La{" "}
        <a href="https://www.argentina.gob.ar/aaip/datospersonales">
          Agencia de Acceso a la Información Pública (AAIP)
        </a>{" "}
        es la autoridad de control de la Ley 25.326 y recibe denuncias y reclamos por
        incumplimientos de las normas de protección de datos personales.
      </p>
    </Legal>
  )
}
