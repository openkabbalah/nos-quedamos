import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { afterAll, beforeAll, expect, it } from "vitest"

const db = new PGlite({ extensions: { btree_gist } })
beforeAll(async () => {
  for (const file of [
    "tests/bootstrap.sql",
    ...readdirSync("supabase/migrations")
      .sort()
      .map((f) => "migrations/" + f),
  ])
    await db.exec(readFileSync("supabase/" + file, "utf8"))
}, 60000)
afterAll(() => db.close())

let n = 0
async function escribe(phone: string, author: "lead" | "fer", text: string, stop = false) {
  const item = {
    id: "w" + ++n,
    at: String(Math.floor(Date.now() / 1000) - 100 + n),
    author,
    phone,
    text,
    history: false,
    stop,
    ad: false,
  }
  await db.query("select public.wa_ingreso($1::jsonb)", [JSON.stringify([item])])
}
const baja = async (phone: string) =>
  (
    await db.query<{ baja: boolean }>(
      "select bot_baja is not null as baja from public.leads where whatsapp=$1",
      [phone],
    )
  ).rows[0].baja

it("un No que contesta a Fer no da de baja; pedirlo claramente sí", async () => {
  const phone = "+5491100000001"
  await escribe(phone, "lead", "Hola")
  await escribe(phone, "fer", "¿Tiene número?")
  await escribe(phone, "lead", "No", true)
  expect(await baja(phone)).toBe(false)
  await escribe(phone, "lead", "no me escriban más", true)
  expect(await baja(phone)).toBe(true)
})

it("un No suelto sin Fer en la charla sigue siendo baja", async () => {
  const phone = "+5491100000002"
  await escribe(phone, "lead", "Hola")
  await escribe(phone, "lead", "No", true)
  expect(await baja(phone)).toBe(true)
})
