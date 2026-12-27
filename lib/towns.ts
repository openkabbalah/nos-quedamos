import type { Directory, Listing } from "./directory"

export const towns = [
  "Capilla del Monte",
  "Nono",
  "Mina Clavero",
  "Los Reartes",
  "Villa General Belgrano",
  "Santa Rosa de Calamuchita",
  "Villa Carlos Paz",
  "Cosquín",
  "La Falda",
]
export const townSlug = (name: string) =>
  name.trim().normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, "-")
export const townPath = (town: string, page = 1) =>
  "/alojamientos/en/" + townSlug(town) + (page > 1 ? "?pagina=" + page : "")
export function townOf(p: Listing) {
  if (townSlug(p.province ?? "") !== "cordoba") return
  const slug = townSlug(p.locality ?? "")
  return towns.find((t) => townSlug(t) === slug)
}

export const pageSize = 12
export async function townDirectory(
  town: string,
  page: number,
  source: AsyncIterable<Listing>,
): Promise<Directory> {
  const items: Listing[] = []
  let total = 0
  for await (const item of source) {
    if (townOf(item) !== town) continue
    if (total >= (page - 1) * pageSize && items.length < pageSize) items.push(item)
    total++
  }
  return { items, total }
}
