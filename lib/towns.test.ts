import { it, expect } from "vitest"
import { townPath, townOf, townDirectory, towns } from "./towns"
import type { Listing } from "./directory"

const item = (locality: string, province = "Córdoba") => ({ locality, province }) as Listing
it("identifica las nueve localidades cordobesas por nombre completo", () => {
  expect(new Set(towns.map((t) => townPath(t))).size).toBe(9)
  expect(townPath("Cosquín")).toBe("/alojamientos/en/cosquin")
  expect(townOf(item(" COSQUIN ", "CORDOBA"))).toBe("Cosquín")
  expect(townOf(item("Santa  Rosa de Calamuchita"))).toBe("Santa Rosa de Calamuchita")
  expect(townOf(item("Villa La Falda"))).toBeUndefined()
  expect(townOf(item("Nono", "San Luis"))).toBeUndefined()
})
it("cuenta ambas fuentes incluso si los avisos empiezan en otra página", async () => {
  async function* rows() {
    yield item("Nono Norte")
    for (let i = 0; i < 12; i++) yield item("Nono")
    yield { ...item("NONO"), free: true }
  }
  expect(await townDirectory("Nono", 2, rows())).toEqual({
    total: 13,
    items: [{ ...item("NONO"), free: true }],
  })
  expect(await townDirectory("Cosquín", 1, rows())).toEqual({ total: 0, items: [] })
})
