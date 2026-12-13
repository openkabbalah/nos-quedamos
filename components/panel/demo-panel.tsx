"use client"
import { useMemo } from "react"
import { ArrowLeft } from "lucide-react"
import type { DemoData } from "@/lib/demo-panel"
import { Panel } from "./panel"
import { PanelSourceProvider, type PanelSource } from "./source"

const notice = "Es un panel de muestra: en tu panel real esto se guarda al instante."

export function DemoPanel({
  token,
  name,
  today,
  data,
}: {
  token: string
  name: string
  today: string
  data: DemoData
}) {
  const source = useMemo<PanelSource>(
    () => ({
      demo: true,
      loadCalendar: async (_p, d1, d2) => ({
        ...data.calendar,
        bookings: data.calendar.bookings.filter((b) => b.start < d2 && b.end > d1),
      }),
      loadBooking: async (_p, id) => data.details[id],
      loadCleaning: async () => data.cleaning,
      apply: async () => notice,
      loadReport: async () => data.report,
      loadSettings: async () => data.settings,
      saveSetting: async () => notice,
      uploadPhoto: async () => null,
      loadOperations: async (_p, page) =>
        page === "Experiencias"
          ? { slots: [] }
          : page === "Grupos"
            ? { groups: [] }
            : { alerts: [] },
      updateOperation: async () => false,
      loadPlan: async () => ({
        pro: true,
        contracted: false,
        trial: true,
        until: new Date(Date.now() + 15 * 86400000).toISOString(),
        founder: null,
        founderUntil: null,
        monthly: null,
        template: "clasica",
        slug: "",
        upgrade: null,
        mercadoPago: false,
        units: data.settings.units.map((u) => ({
          id: String(u.id),
          name: String(u.name),
          token: "00000000-0000-4000-8000-000000000000",
        })),
        feeds: [],
      }),
      updatePlan: async () => notice,
      syncNow: async () => notice,
      loadReviews: async () => ({
        pro: true,
        place: null,
        placeName: null,
        reviewUrl: null,
        average: 4.8,
        items: [
          [
            "Lucía P.",
            5,
            "Un lugar soñado. Todo impecable y la atención, de diez. Volvemos seguro.",
          ],
          ["Martín G.", 5, "Las cabañas son tal cual las fotos. Reservar fue facilísimo."],
          ["Carla R.", 4, "Muy lindo y tranquilo. Sumaría más toallas, el resto perfecto."],
        ].map(([author, rating, body], i) => ({
          id: "demo-" + i,
          author: String(author),
          rating: Number(rating),
          body: String(body),
          reply: i === 0 ? "¡Gracias, Lucía! Los esperamos de nuevo." : null,
          stay: today,
          created: today,
        })),
      }),
      updateReviews: async () => notice,
      findPlaces: async () => notice,
    }),
    [data, today],
  )
  const property = data.settings.properties[0]
  return (
    <PanelSourceProvider value={source}>
      <aside className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-3 bg-stone-900 px-4 py-3 text-center text-sm text-white">
        Panel de muestra de {name} con datos de ejemplo. Nada de lo que toques se guarda.
        <a href={"/vista/" + token} className="inline-flex items-center gap-1 underline">
          <ArrowLeft size={14} />
          Volver a la vista previa
        </a>
      </aside>
      <Panel
        properties={[
          { id: String(property.id), name, slug: String(property.slug ?? ""), role: "owner" },
        ]}
        email="Panel de muestra"
        today={today}
        url=""
        anonKey=""
      />
    </PanelSourceProvider>
  )
}
