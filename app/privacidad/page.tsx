import Link from "next/link"
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-16 leading-relaxed">
      <Link href="/">← Nos Quedamos</Link>
      <h1 className="text-3xl">Política de privacidad</h1>
      <p>
        El alojamiento administra la información de sus huéspedes. Nos Quedamos procesa por su
        cuenta datos de contacto, estadías, preferencias y comprobantes para gestionar
        reservas, cobros y comunicaciones. Usamos datos de las cuentas para autenticar al
        equipo, facturar y prestar soporte auditado.
      </p>
      <p>
        Usamos cookies de sesión y almacenamiento local para recordar visitas. Cloudflare y
        Supabase alojan y procesan información. Mercado Pago gestiona los pagos, Resend entrega
        correos y Sentry recibe diagnósticos técnicos. Estos proveedores pueden procesar datos
        fuera de Argentina.
      </p>
      <p>
        Conservamos la información mientras sea necesaria para el servicio, la seguridad y las
        obligaciones legales. Para acceder, rectificar o suprimir datos de una reserva,
        contactá al alojamiento. Podés reclamar ante la Agencia de Acceso a la Información
        Pública.
      </p>
      {process.env.PLATFORM_CONTACT && <p>Contacto · {process.env.PLATFORM_CONTACT}</p>}
    </main>
  )
}
