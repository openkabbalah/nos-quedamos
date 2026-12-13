import { ModulePage } from "@/components/booking/module-page"
export default async function Booking({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return (
    <ModulePage
      title="Página de reservas"
      subtitle={`Las reservas en /${slug} todavía no están habilitadas.`}
    />
  )
}
