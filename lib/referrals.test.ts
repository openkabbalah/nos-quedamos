import { it } from "vitest"
import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"

it("comisión neta, redondeo, descuento, tope sin arrastre, idempotencia, identidad y permisos", async () => {
  const db = new PGlite({ extensions: { btree_gist } })
  try {
    for (const file of [
      "tests/bootstrap.sql",
      ...readdirSync("supabase/migrations")
        .sort()
        .map((x) => "migrations/" + x),
      "seed.sql",
      "tests/referrals.sql",
    ]) {
      await db.exec(readFileSync("supabase/" + file, "utf8"))
    }
  } finally {
    await db.close()
  }
}, 45000)
