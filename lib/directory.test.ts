import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { it, expect, afterAll, beforeAll } from "vitest"
import { directoryFilters, directoryLink, type Directory, type Params } from "./directory"

it("solo conserva filtros válidos al paginar", () => {
  const filters = directoryFilters({
    nombre: "  Las Parras  ",
    personas: "-2",
    precio: "1e5",
    wifi: "1",
    pagina: "-4",
    otro: "1",
  })
  expect(filters.pagina).toBe(1)
  expect(directoryLink(filters, 2)).toBe("/alojamientos?nombre=Las+Parras&wifi=1&pagina=2")
})

const db = new PGlite({ extensions: { btree_gist } })
beforeAll(async () => {
  for (const file of [
    "tests/bootstrap.sql",
    ...readdirSync("supabase/migrations")
      .sort()
      .map((f) => "migrations/" + f),
    "seed.sql",
  ]) {
    await db.exec(readFileSync("supabase/" + file, "utf8"))
  }
  await db.exec(`
 update properties set max_pets=1,whatsapp='5491111111111',bank_details='{"alias":"privado"}';
 update unit_types set amenities=array['Piscina climatizada','Wi-Fi','Parrilla'];
 select private.create_demo('{"name":"Vista privada","slug":"vista-privada","types":[{"name":"Doble","capacity":2,"base_price":9000000,"units":["1"]}]}');
 set role anon;
 `)
}, 30000)
afterAll(() => db.close())
async function search(params: Params = {}) {
  const result = await db.query<{ data: Directory }>(
    "select public.property_directory($1) as data",
    [JSON.stringify(directoryFilters(params))],
  )
  return result.rows[0].data
}
it("filtra en el servidor y compara pesos con centavos según la capacidad", async () => {
  const params = {
    nombre: "calma",
    zona: "cordoba",
    personas: "4",
    precio: "120000",
    pileta: "1",
    wifi: "1",
    mascotas: "1",
  }
  const result = await search(params)
  expect(result.total).toBe(1)
  expect(result.items[0]).toMatchObject({
    price: "12000000",
    capacity: 4,
    locality: "Agua de Oro",
    province: "Córdoba",
  })
  for (const overrides of [
    { zona: "Neuquén" },
    { nombre: "Privada" },
    { personas: "5" },
    { precio: "119999" },
    { aire: "1" },
  ]) {
    expect((await search({ ...params, ...overrides })).total).toBe(0)
  }
})
it("la consulta anónima excluye demos y solo devuelve campos públicos", async () => {
  const { items, total } = await search()
  expect(total).toBe(1)
  expect(Object.keys(items[0]).sort()).toEqual([
    "amenities",
    "capacity",
    "locality",
    "max_pets",
    "name",
    "ota_airbnb_markup",
    "ota_booking_markup",
    "photo",
    "price",
    "province",
    "slug",
  ])
  await expect(db.query("select * from public.properties")).rejects.toThrow()
})

it("omite abonos vencidos, estados suspendidos y propiedades que el dueño ocultó", async () => {
  await db.exec("reset role;begin")
  try {
    for (const sql of [
      "update organizations set expires_at=now()-interval '1 hour'",
      "update organizations set expires_at=null,subscription_status='suspended'",
      "update organizations set subscription_status='active';update properties set listed=false",
    ]) {
      await db.exec(sql)
      expect((await search()).total).toBe(0)
    }
    await db.exec("update properties set listed=true")
    expect((await search()).total).toBe(1)
  } finally {
    await db.exec("rollback;set role anon")
  }
})
it("pagina sin repetir resultados aunque coincidan los nombres", async () => {
  await db.exec("reset role;begin")
  try {
    await db.exec(
      `insert into properties(organization_id,name,slug) select organization_id,'Posada','posada-'||i from properties cross join generate_series(1,13) i where status='active'`,
    )
    const first = await search()
    const second = await search({ pagina: "2" })
    expect(first.total).toBe(14)
    expect(first.items).toHaveLength(12)
    expect(new Set([...first.items, ...second.items].map((i) => i.slug)).size).toBe(14)
  } finally {
    await db.exec("rollback;set role anon")
  }
})
