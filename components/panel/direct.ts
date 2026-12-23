import { createBrowserClient } from "@supabase/ssr"
import type { PanelSource } from "./source"
import type { CalendarData, Detail, CleaningRow } from "@/lib/panel"
import type { Guest, Report } from "@/lib/reports"
import type { SettingsData } from "@/lib/settings"

// Las lecturas del panel van del navegador a Supabase, sin pasar por el Worker: cada acción
// del servidor gasta más CPU que la que permite el plan gratuito de Cloudflare.
// Los permisos son los mismos, porque las funciones validan al usuario de la sesión.
export function directReads(
  url: string,
  key: string,
): Pick<
  PanelSource,
  "loadCalendar" | "loadBooking" | "loadCleaning" | "loadReport" | "loadSettings"
> {
  async function read<T>(name: string, args: Record<string, string>) {
    const { data, error } = await createBrowserClient(url, key).rpc(name, args)
    if (error) throw Error("No se pudo consultar el alojamiento")
    return data as T
  }
  return {
    loadCalendar: (p, d1, d2) => read<CalendarData>("panel_window", { p, d1, d2 }),
    loadBooking: (p, booking) => read<Detail>("panel_detail", { p, booking }),
    loadCleaning: (p) => read<CleaningRow[]>("cleaning_board", { p }),
    loadSettings: (p) => read<SettingsData>("panel_settings", { p }),
    async loadReport(p, withGuests = false): Promise<Report> {
      const [report, guests] = await Promise.all([
        read<Report>("panel_report", { p }),
        withGuests ? read<Guest[]>("panel_guests", { p }) : undefined,
      ])
      return { ...report, guests }
    },
  }
}
