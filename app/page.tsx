import Link from "next/link"
import Image from "next/image"
import { Sunrise, CalendarRange, Wallet, Users } from "lucide-react"
export default function Landing() {
  const contact = process.env.PLATFORM_CONTACT
  return (
    <main className="mx-auto max-w-7xl px-5 sm:px-10">
      <header className="flex items-center justify-between py-7 text-primary">
        <strong className="flex items-center gap-2">
          <Sunrise />
          Nos Quedamos
        </strong>
        <Link href="/panel">Ingresá →</Link>
      </header>
      <section className="grid items-center gap-9 py-10 lg:grid-cols-2">
        <div>
          <p className="text-sm font-semibold tracking-widest text-primary">
            RESERVAS DIRECTAS
          </p>
          <h1 className="my-6 text-5xl leading-tight font-semibold tracking-tight sm:text-6xl">
            Tu alojamiento, de la consulta al check-out.
          </h1>
          <p className="max-w-md text-lg text-muted-foreground">
            Mostrá tus unidades, recibí señas y organizá cada estadía desde un solo calendario.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <Link className="rounded-full bg-primary px-6 py-4 text-white" href="/alma-calma">
              Conocé la página de reservas
            </Link>
            {contact && (
              <a href={"mailto:" + contact + "?subject=Prueba%20de%2015%20días"}>
                Pedí tu prueba →
              </a>
            )}
          </div>
          <p className="mt-5 text-sm">
            Sin costo de instalación · Sin comisión por reserva · 15 días gratis
          </p>
        </div>
        <Image
          priority
          src="/demo/alma-0.jpg"
          alt="Alojamiento entre las sierras"
          width={900}
          height={760}
          className="aspect-[6/5] w-full rounded-3xl object-cover"
        />
      </section>
      <section className="grid gap-8 border-y py-10 md:grid-cols-3">
        {(
          [
            [
              CalendarRange,
              "Un calendario compartido",
              "Cambiá fechas, ajustá tarifas y bloqueá unidades.",
            ],
            [Wallet, "Señas en tu cuenta", "Cobrá por transferencia o Mercado Pago."],
            [Users, "Tu equipo conectado", "Asigná permisos a recepción y limpieza."],
          ] as const
        ).map(([Icon, title, body]) => (
          <div key={title}>
            <Icon className="text-primary" />
            <h2 className="my-3 text-xl font-semibold">{title}</h2>
            {body}
          </div>
        ))}
      </section>
      <section className="my-8 grid gap-6 rounded-3xl bg-primary p-7 text-white sm:grid-cols-2">
        <div>
          <h2 className="text-xl font-semibold">Abono mensual</h2>
          <p className="my-2 text-4xl font-semibold">
            $49.000 <span className="text-base">por mes</span>
          </p>
          <p>Opcional Booking/Airbnb · $29.000 por mes</p>
        </div>
        <div>
          <h2 className="text-xl font-semibold">Precio fundador</h2>
          <p className="my-2 text-4xl font-semibold">
            $39.000 <span className="text-base">por mes</span>
          </p>
          <p>
            Durante 12 meses para los primeros 10 alojamientos activados. Después se aplica el
            abono regular.
          </p>
        </div>
      </section>
      <footer className="flex flex-wrap gap-6 py-8 text-sm">
        <Link href="/privacidad">Privacidad</Link>
        <Link href="/terminos">Términos</Link>
        <Link href="/estado">Estado del sistema</Link>
      </footer>
    </main>
  )
}
