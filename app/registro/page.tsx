import { ReferralBanner, RequestForm } from "@/components/referrals/public"
import { landingTheme, SiteHeader, SiteFooter } from "@/components/landing/site"
export default async function Registration({
  searchParams,
}: {
  searchParams: Promise<{ solicitud?: string }>
}) {
  return (
    <div style={landingTheme} className="nq-pagina">
      <SiteHeader nav={[]} cta="#solicitud" ctaLabel="Pedir prueba" />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="mb-6 text-center text-4xl font-bold">Pedí tu prueba gratis</h1>
        <ReferralBanner register />
        <p className="mt-6 text-center">
          Probá nuestro sistema de reservas simple. Revisamos tu solicitud y te la activamos en
          el día.
        </p>
        <RequestForm status={(await searchParams).solicitud} />
      </main>
      <SiteFooter />
    </div>
  )
}
