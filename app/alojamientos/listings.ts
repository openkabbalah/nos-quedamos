import { createClient } from "@supabase/supabase-js"
import { supabaseUrl, publishableKey } from "@/lib/supabase/config"

import { rpc } from "@/lib/booking-server"
import { enabled } from "./server"
import { directoryFilters, type Directory, type Filters } from "@/lib/directory"
import { pageSize, townOf, towns, townDirectory } from "@/lib/towns"
import { cache } from "react"
export { pageSize }

export async function listings(filters: Filters, strict = false): Promise<Directory | null> {
  const url = process.env.SUPABASE_SERVER_URL || supabaseUrl
  if (!url || !publishableKey) return null
  const db = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data, error } = await db.rpc("property_directory", { filters })
  if (error || !data || !enabled) return error ? null : data
  const free = await rpc<Directory>("free_directory", {
    filters,
    skip_rows: Math.max(0, (filters.pagina - 1) * pageSize - data.total),
    take_rows: pageSize - data.items.length,
  }).catch(() => null)
  return free
    ? { total: data.total + free.total, items: [...data.items, ...free.items] }
    : strict
      ? null
      : data
}

// El filtro de zona busca subcadenas. Verificamos localidad y provincia antes de contar.
async function* candidates(zona: string) {
  for (let pagina = 1; ; pagina++) {
    const batch = await listings(directoryFilters({ zona, pagina: String(pagina) }), true)
    if (!batch) throw Error("No pudimos cargar el directorio completo")
    yield* batch.items
    if (pagina * pageSize >= batch.total || !batch.items.length) return
  }
}
export const localListings = cache((town: string, page: number) =>
  townDirectory(town, page, candidates(town)),
)

export async function publishedTowns() {
  const found = new Set<string>()
  for await (const item of candidates("Córdoba")) {
    const town = townOf(item)
    if (town) found.add(town)
    if (found.size === towns.length) break
  }
  return [...found].sort()
}
