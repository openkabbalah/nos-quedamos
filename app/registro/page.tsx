import { ReferralBanner, RequestForm } from "@/components/referrals/public"
import { landingTheme, SiteHeader, SiteFooter } from "@/components/landing/site"
export default async function Registration({
  searchParams,
}: {
  searchParams: Promise<{ solicitud?: string }>
}) {
  return (
    <div style={landingTheme} className="nq-pagina">
      <SiteHeader nav={[]} cta="#solicitud" ctaLabel="Registrarme" />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="mb-6 text-center text-4xl font-bold">Registrá tu alojamiento</h1>
        <ReferralBanner register />
        <p className="mt-6 text-center">
          Dejanos tus datos. El equipo de Nos Quedamos te va a ayudar a poner en marcha tu
          motor de reservas.
        </p>
        <RequestForm status={(await searchParams).solicitud} />
      </main>
      <SiteFooter />
    </div>
  )
}
