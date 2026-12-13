import Link from "next/link"
export default function Page() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-16 leading-relaxed">
      <Link href="/">← Nos Quedamos</Link>
      <h1 className="text-3xl">Términos de uso</h1>
      <p>
        Nos Quedamos ofrece software de reservas. Cada alojamiento responde por sus precios,
        disponibilidad, prestación, cancelaciones y devoluciones. Revisá las políticas
        publicadas antes de reservar.
      </p>
      <p>
        El alojamiento debe mantener sus datos actualizados, proteger las credenciales y contar
        con autorización para importar contactos y publicar imágenes. Se prohíbe acceder a
        información de terceros sin permiso.
      </p>
      <p>
        La prueba dura 30 días desde el alta. El abono en pesos acordado se renueva
        mensualmente al autorizar Mercado Pago. Podés cancelar futuras renovaciones desde
        Mercado Pago. Al vencer el plazo cubierto, el panel queda en modo consulta y la página
        de reservas se suspende siete días después. Las reservas existentes siguen a cargo del
        alojamiento.
      </p>
      {process.env.PLATFORM_CONTACT && <p>Contacto · {process.env.PLATFORM_CONTACT}</p>}
    </main>
  )
}
