import { createServer } from "node:http"
import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"

// Solo loopback y datos efímeros. Emula el transporte PostgREST, no las reglas de negocio.
const db = new PGlite({ extensions: { btree_gist } })
for (const file of [
  "tests/bootstrap.sql",
  ...readdirSync("supabase/migrations")
    .sort()
    .map((f) => "migrations/" + f),
  "seed.sql",
  "demo.sql",
]) {
  await db.exec(readFileSync("supabase/" + file, "utf8"))
}
const procedures = {
  booking_page: ["p_slug"],
  booking_options: ["p_request"],
  booking_calendar: ["p_property", "p_month", "p_start"],
  begin_checkout: ["p_request", "p_ref", "p_contact"],
  receipt_folder: ["p_token"],
  finish_checkout: ["p_token", "p_method", "p_receipt"],
}
createServer(async (req, res) => {
  const send = (value, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" })
    res.end(JSON.stringify(value))
  }
  try {
    if (req.url === "/") return send(true)
    let body = ""
    for await (const chunk of req) body += chunk
    if (
      req.url.startsWith("/storage/v1/object/booking-receipts/") &&
      req.method === "POST" &&
      body.includes("%PDF-")
    ) {
      return send({ Key: req.url })
    }
    const args = JSON.parse(body || "{}")
    if (req.url === "/state") {
      const { rows } = await db.query(
        `select b.status,b.code,b.total::text,b.deposit::text,p.method,p.receipt,
 (select count(*)::int from holds h where h.booking_id=b.id) holds
 from bookings b left join payments p on p.booking_id=b.id
 where b.check_in=$1 order by b.created_at desc`,
        [args.date],
      )
      return send(rows)
    }
    if (req.url === "/expire") {
      await db.query(
        "update holds set expires_at=now()-interval '1 second' where check_in=$1",
        [args.date],
      )
      await db.exec("select public.expire_holds()")
      return send(true)
    }
    const name = req.url.split("/").pop()
    if (!Object.hasOwn(procedures, name)) return send({}, 404)
    const keys = procedures[name]
    const values = keys.map((key) =>
      typeof args[key] === "object" && args[key] !== null
        ? JSON.stringify(args[key])
        : args[key],
    )
    const { rows } = await db.transaction(async (tx) => {
      await tx.exec("set local role service_role")
      return tx.query(
        "select public." +
          name +
          "(" +
          keys.map((_, i) => "$" + (i + 1)).join(",") +
          ") as data",
        values,
      )
    })
    send(rows[0].data)
  } catch (e) {
    console.error(e.message)
    send({ message: e.message }, 400)
  }
}).listen(3102, "127.0.0.1")
