import { createHmac } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { beforeAll, afterAll, beforeEach, afterEach, it, expect, vi } from "vitest"
import { handle } from "../supabase/functions/payments/service"

const db = new PGlite({ extensions: { btree_gist } })
const property = "10000000-0000-4000-8000-000000000001"
const read = (file: string) => readFileSync("supabase/" + file, "utf8")
beforeAll(async () => {
  for (const file of [
    "tests/bootstrap.sql",
    ...readdirSync("supabase/migrations")
      .sort()
      .map((f) => "migrations/" + f),
    "seed.sql",
  ])
    await db.exec(read(file))
}, 30000)
afterAll(() => db.close())
beforeEach(async () => {
  await db.exec(`begin;
 insert into auth.users(id,email) values ('20000000-0000-4000-8000-000000000001','owner@example.test');
 insert into members(property_id,user_id,role) values ('${property}','20000000-0000-4000-8000-000000000001','owner');
 update message_templates set body='Hola {nombre}, saldo {saldo}' where event='Confirmación' and channel='email';`)
})
afterEach(async () => {
  vi.unstubAllGlobals()
  await db.exec("rollback")
})
async function hold() {
  const request = {
    propertyId: property,
    checkIn: "2099-05-22",
    checkOut: "2099-05-25",
    adults: 2,
    children: 0,
    babies: 0,
    pets: 0,
    extras: [],
  }
  const { rows } = await db.query<{ token: string }>(
    `select begin_checkout($1,booking_options($1)->0->>'ref',$2)->>'token' token`,
    [request, { name: "Ana", email: "ana@example.test", phone: "+5491100000000" }],
  )
  return rows[0].token
}

it("OAuth, seña, webhook firmado duplicado y un solo mail de confirmación", async () => {
  const config: Record<string, string> = {
    MP_MODE: "sandbox",
    SUPABASE_URL: "https://db.test",
    MP_TOKEN_KEY: btoa("a".repeat(32)),
  }
  const env = (key: string) => config[key] || "test"
  const post = (body: object) =>
    handle(
      new Request("https://db.test/functions/v1/payments", {
        method: "POST",
        headers: { "x-internal": "test" },
        body: JSON.stringify(body),
      }),
      env,
    )
  const sent: string[] = []
  let reference = ""
  let failure: unknown
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    try {
      const path = new URL(url).pathname
      const input = init.body ? JSON.parse(String(init.body)) : {}
      switch (path) {
        case "/oauth/token":
          return Response.json({
            user_id: 42,
            access_token: "sensitive",
            refresh_token: "refresh",
            expires_in: 7200,
          })
        case "/rest/v1/mp_accounts":
          if (init.method === "GET")
            return Response.json((await db.query("select * from mp_accounts")).rows)
          expect(input.ciphertext).not.toContain("sensitive")
          await db.query(
            "insert into mp_accounts select * from jsonb_populate_record(null::mp_accounts,$1)",
            [input],
          )
          return new Response(null, { status: 201 })
        case "/rest/v1/rpc/mp_checkout":
          return Response.json(
            (await db.query<{ c: unknown }>("select mp_checkout($1) c", [input.p_token]))
              .rows[0].c,
          )
        case "/checkout/preferences":
          expect(new Headers(init.headers).get("Authorization")).toBe("Bearer sensitive")
          expect(input.items[0]).toMatchObject({ currency_id: "ARS", unit_price: 48000 })
          reference = input.external_reference
          return Response.json({ sandbox_init_point: "https://sandbox.test/pay" })
        case "/v1/payments/123":
          return Response.json({
            id: 123,
            status: "approved",
            live_mode: false,
            collector_id: 42,
            currency_id: "ARS",
            transaction_amount: 48000,
            external_reference: reference,
          })
        case "/rest/v1/rpc/mp_credit":
          await db.query("select mp_credit($1,$2,$3,$4,$5)", [
            input.p_property,
            input.p_collector,
            input.p_reference,
            input.p_payment,
            input.p_amount,
          ])
          return Response.json("ok")
        case "/rest/v1/rpc/claim_mail":
          return Response.json(
            (
              await db.query(
                "select id,sender,event,recipient,body,attempts,created_at from claim_mail()",
              )
            ).rows,
          )
        case "/emails":
          if (input.to[0] === "ana@example.test") sent.push(input.text)
          return Response.json({ id: crypto.randomUUID() })
        case "/rest/v1/message_log":
          await db.query("update message_log set status=$1,provider_id=$2 where id=$3", [
            input.status,
            input.provider_id,
            new URL(url).searchParams.get("id")?.slice(3),
          ])
          return new Response(null, { status: 204 })
        default:
          throw Error(path)
      }
    } catch (error) {
      failure = error
      throw error
    }
  })
  expect(
    (await post({ action: "connect", property, code: "code", verifier: "proof" })).status,
  ).toBe(200)
  const response = await post({ action: "preference", token: await hold() })
  if (failure) throw failure
  expect(await response.json()).toEqual({ checkout: "https://sandbox.test/pay" })
  const signature = createHmac("sha256", "test")
    .update("id:123;request-id:abc;ts:123;")
    .digest("hex")
  const notify = (hash: string) =>
    handle(
      new Request("https://db.test/functions/v1/payments?data.id=123&property=" + property, {
        method: "POST",
        headers: { "x-request-id": "abc", "x-signature": "ts=123,v1=" + hash },
      }),
      env,
    )
  expect((await notify("bad")).status).toBe(401)
  for (let i = 0; i < 2; i++) {
    const result = await notify(signature)
    if (failure) throw failure
    expect(result.status).toBe(200)
    await post({ action: "mail" })
    if (failure) throw failure
  }
  expect(sent).toEqual(["Hola Ana, saldo $ 192.000"])
  expect(
    (
      await db.query(
        "select b.status,p.status paid from bookings b join payments p on b.id=p.booking_id",
      )
    ).rows,
  ).toEqual([{ status: "confirmed", paid: "approved" }])
  expect(
    (await db.query("select status from message_log where event='Confirmación'")).rows,
  ).toEqual([{ status: "sent" }])
})

it.each([false, true])("pago tardío con todas las unidades ocupadas = %s", async (full) => {
  await db.query("insert into mp_accounts values ($1,'42','cipher',now())", [property])
  const token = await hold()
  const { rows } = await db.query<{ ref: string }>(
    "select mp_checkout($1)->>'reference' ref",
    [token],
  )
  await db.exec("update holds set expires_at=now()-interval '1 minute';select expire_holds()")
  await db.query(
    `insert into blocks(property_id,unit_id,check_in,check_out)
 select property_id,id,'2099-05-22','2099-05-25' from units where name='B1' or $1`,
    [full],
  )
  const result = await db.query("select mp_credit($1,'42',$2,'123',4800000) result", [
    property,
    rows[0].ref,
  ])
  expect(result.rows).toEqual([{ result: full ? "refund_pending" : "confirmed" }])
  if (full) {
    expect((await db.query("select status from bookings")).rows).toEqual([
      { status: "expired" },
    ])
    expect((await db.query("select event,recipient from message_log")).rows).toEqual([
      { event: "Devolución pendiente", recipient: "owner@example.test" },
    ])
  } else
    expect(
      (await db.query("select name from units join booking_units on units.id=unit_id")).rows,
    ).toEqual([{ name: "B2" }])
})

it("programa cada aviso una vez según el día en Córdoba y omite cancelaciones", async () => {
  await db.exec(`
   insert into guests(property_id,name,email) values ('${property}','Ana','ana@example.test');
   with clock as (select (now() at time zone 'America/Argentina/Cordoba')::date today)
   insert into bookings(property_id,guest_id,code,status,check_in,check_out,total,deposit,balance)
   select property_id,id,code,s::booking_status,today+d,today+d+2,10000,2000,8000
   from guests cross join clock cross join (values ('A','confirmed',3),('B','confirmed',0),
     ('C','completed',-3),('D','cancelled',3)) x(code,s,d);
   select private.reminders();
   select private.reminders();
 `)
  const result =
    await db.query(`select code,event from message_log join bookings on bookings.id=booking_id
   where event in ('Recordatorio','Llegada','Reseña') order by code`)
  expect(result.rows).toEqual([
    { code: "A", event: "Recordatorio" },
    { code: "B", event: "Llegada" },
    { code: "C", event: "Reseña" },
  ])
})

it("impide al dueño leer el token, acreditar por RPC o insertar correos", async () => {
  await db.exec(
    'set local role authenticated; set local request.jwt.claims=\'{"sub":"20000000-0000-4000-8000-000000000001"}\'',
  )
  const result =
    await db.query(`select has_column_privilege('mp_accounts','ciphertext','select') as token,
 has_function_privilege('mp_credit(uuid,text,uuid,text,bigint)','execute') as credit,
 has_table_privilege('message_log','insert') as enqueue`)
  expect(result.rows).toEqual([{ token: false, credit: false, enqueue: false }])
})
