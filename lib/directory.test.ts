import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { it, expect, afterAll, beforeAll } from "vitest"
import {
  dateIssue,
  bookingLink,
  directoryFilters,
  directoryLink,
  type Directory,
  type Params,
} from "./directory"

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
 update properties set directory_opt_in=true,max_pets=1,whatsapp='5491111111111',bank_details='{"alias":"privado"}';
 update unit_types set amenities=array['Piscina climatizada','Wi-Fi','Parrilla'];
 select private.create_demo('{"name":"Vista privada","slug":"vista-privada","types":[{"name":"Doble","capacity":2,"base_price":9000000,"units":["1"]}]}');
 update properties set directory_opt_in=true where status='demo';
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
      "update organizations set subscription_status='active';update properties set directory_opt_in=false,listed=true",
    ]) {
      await db.exec(sql)
      expect((await search()).total).toBe(0)
    }
    await db.exec("update properties set directory_opt_in=true")
    expect((await search()).total).toBe(1)
  } finally {
    await db.exec("rollback;set role anon")
  }
})
it("pagina sin repetir resultados aunque coincidan los nombres", async () => {
  await db.exec("reset role;begin")
  try {
    await db.exec(
      `insert into properties(organization_id,name,slug,directory_opt_in) select organization_id,'Posada','posada-'||i,true from properties cross join generate_series(1,13) i where status='active';
      insert into unit_types(property_id,name,capacity,base_price) select id,'Doble',2,1000*split_part(slug,'-',2)::int from properties where name='Posada';
      insert into units(property_id,name,unit_type_id) select property_id,'Casa',id from unit_types where name='Doble' and property_id in(select id from properties where name='Posada')`,
    )
    expect((await search({ orden: "asc" })).items[0].price).toBe("1000")
    expect((await search({ orden: "desc" })).items[0].slug).toBe("alma-calma")
    const first = await search()
    const second = await search({ pagina: "2" })
    expect(first.total).toBe(14)
    expect(first.items).toHaveLength(12)
    expect(new Set([...first.items, ...second.items].map((i) => i.slug)).size).toBe(14)
  } finally {
    await db.exec("rollback;set role anon")
  }
})

it("valida fechas civiles y conserva la búsqueda al paginar y reservar", () => {
  const f = directoryFilters({
    desde: "2099-02-01",
    hasta: "2099-02-05",
    personas: "3",
    orden: "desc",
  })
  expect(dateIssue(f)).toBeUndefined()
  expect(directoryLink(f, 2)).toContain(
    "desde=2099-02-01&hasta=2099-02-05&orden=desc&pagina=2",
  )
  expect(bookingLink("posada", f)).toBe("/posada?desde=2099-02-01&hasta=2099-02-05&personas=3")
  for (const hasta of [undefined, "2099-02-01", "2099-02-29", "2101-01-01"])
    expect(dateIssue({ ...f, hasta })).toBeTruthy()
})

it("ni el valor histórico ni publicar alcanzan para figurar en listado o sitemap", async () => {
  await db.exec("reset role;begin")
  try {
    await db.exec(
      "insert into properties(organization_id,name,slug,listed) select organization_id,'Oculto','oculto',true from properties where slug='alma-calma'; update properties set directory_opt_in=false,listed=true where slug='alma-calma';set local role anon",
    )
    expect((await search()).total).toBe(0)
    expect((await db.query("select directory_slugs() as slugs")).rows[0]).toEqual({
      slugs: [],
    })
  } finally {
    await db.exec("rollback;set role anon")
  }
})

it("cotiza con mínimos, promociones, adicionales, inventario y salida exclusiva", async () => {
  await db.exec("reset role;begin")
  const params = { desde: "2099-02-01", hasta: "2099-02-04", personas: "4" }
  try {
    await db.exec(`update unit_types set included_guests=2,extra_guest_price=10000 where capacity=4;
 insert into promotions(property_id,kind,percent,conditions,name) select id,'long_stay',10,'{"min_nights":3}','Promo' from properties where slug='alma-calma';
 insert into seasons(property_id,unit_type_id,name,starts_on,ends_on,price,min_nights)
 select property_id,id,'Verano','2099-02-01','2099-02-03',15000000,3 from unit_types where capacity=4;`)
    expect((await search(params)).items[0].price).toBe("13518000")
    expect((await search({ ...params, hasta: "2099-02-03" })).total).toBe(0)
    await db.exec(
      `insert into blocks(property_id,unit_id,check_in,check_out) select property_id,id,'2099-02-02','2099-02-04' from units where name in ('B3','B4')`,
    )
    expect((await search(params)).total).toBe(0)
    expect((await search({ ...params, desde: "2099-02-04", hasta: "2099-02-06" })).total).toBe(
      1,
    )
  } finally {
    await db.exec("rollback;set role anon")
  }
})
