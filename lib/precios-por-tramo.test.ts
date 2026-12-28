import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { afterAll, beforeAll, expect, it } from "vitest"

const db = new PGlite({ extensions: { btree_gist } })
const property = "10000000-0000-4000-8000-000000000001"
const type = "10000000-0000-4000-8000-000000000003"

beforeAll(async () => {
  const migrations = readdirSync("supabase/migrations")
    .sort()
    .map((name) => "migrations/" + name)
  for (const file of ["tests/bootstrap.sql", ...migrations, "seed.sql"])
    await db.exec(readFileSync("supabase/" + file, "utf8"))
  await db.query(
    `update public.unit_types set capacity=6, weekend_price=null, price_tiers=$2 where id=$1`,
    [
      type,
      JSON.stringify([
        { hasta: 2, precio: 6500000 },
        { hasta: 4, precio: 7500000 },
        { hasta: 6, precio: 8500000 },
      ]),
    ],
  )
}, 60000)
afterAll(() => db.close())

it.each([
  [1, 0],
  [2, 0],
  [3, 1000000],
  [4, 1000000],
  [5, 2000000],
  [6, 2000000],
])("con %i personas suma %i por noche", async (people, extra) => {
  const { rows } = await db.query<{ units: { typeId: string; surchargePerNight: string }[] }>(
    `select units from private.quote_bundles($1,'2099-05-18','2099-05-20',$2)`,
    [property, people],
  )
  const one = rows.find((r) => r.units.length === 1 && r.units[0].typeId === type)
  expect(one?.units[0].surchargePerNight).toBe(String(extra))
})

it("el primer tramo queda como precio base y sin cargo por persona", async () => {
  const { rows } = await db.query(
    `select base_price::int, included_guests, extra_guest_price::int from public.unit_types where id=$1`,
    [type],
  )
  expect(rows[0]).toEqual({ base_price: 6500000, included_guests: null, extra_guest_price: 0 })
})

it("rechaza tramos desordenados o más grandes que la capacidad", async () => {
  for (const tiers of [
    [
      { hasta: 4, precio: 100 },
      { hasta: 2, precio: 200 },
    ],
    [{ hasta: 9, precio: 100 }],
  ])
    await expect(
      db.query(`update public.unit_types set price_tiers=$2 where id=$1`, [
        type,
        JSON.stringify(tiers),
      ]),
    ).rejects.toThrow()
})
