import { createHmac } from "node:crypto"
import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { beforeAll, afterAll, beforeEach, afterEach, it, expect, vi } from "vitest"
import { handle, signed } from "../supabase/functions/payments/service"

it("registra solo el motivo de rechazo de la firma del webhook", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const requestId = { "x-request-id": "abc" }
  const header = { ...requestId, "x-signature": "ts=123,v1=" + "0".repeat(64) }
  try {
    for (const [headers, id, reason] of [
      [{}, "123", "Falta x-request-id"],
      [requestId, "123", "Falta x-signature"],
      [{ ...requestId, "x-signature": "ts=x" }, "123", "x-signature inválido (ts)"],
      [{ ...requestId, "x-signature": "ts=123,v1=x" }, "123", "x-signature inválido (v1)"],
      [header, "abc", "data.id no numérico"],
      [header, "123", "HMAC no coincide"],
    ] as const) {
      log.mockClear()
      const req = new Request("https://db.test", { headers })
      expect(await signed(req, id, "test-secret")).toBe(false)
      expect(log.mock.calls).toEqual([["payments webhook", reason]])
    }
  } finally {
    log.mockRestore()
  }
})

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
 update message_templates set body='Hola {nombre}, saldo {saldo}' where event='Confirmación' and channel='email';
 update organizations set channel_addon=true;`)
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

it.each([
  [false, false],
  [true, false],
  [false, true],
  [true, true],
])(
  "OAuth, webhook firmado duplicado y un solo mail de confirmación (voucher = %s, orders = %s)",
  async (gift, orders) => {
    const amount = gift ? 60000 : 48000
    const config: Record<string, string> = {
      MP_API: orders ? "orders" : "preferences",
      EMAIL_PROVIDER: "resend",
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
    let paymentStatus = "approved"
    let refunded = 0
    let statusDetail = ""
    const alerts: string[] = []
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
          case "/rest/v1/rpc/gift_order":
            return Response.json(
              (
                await db.query<{ c: unknown }>("select gift_order($1,$2,$3,$4) c", [
                  input.p,
                  input.buyer_email,
                  input.for_name,
                  input.pesos,
                ])
              ).rows[0].c,
            )
          case "/rest/v1/rpc/mp_checkout":
            return Response.json(
              (await db.query<{ c: unknown }>("select mp_checkout($1) c", [input.p_token]))
                .rows[0].c,
            )
          case "/v1/orders":
            expect(orders).toBe(true)
            reference = input.external_reference
            expect(new Headers(init.headers).get("X-Idempotency-Key")).toBe(reference)
            expect(input).toMatchObject({
              type: "online",
              currency: "ARS",
              total_amount: amount + ".00",
              expiration_time: expect.stringMatching(/^PT[1-9]\d*S$/),
            })
            expect(input.config.online.callback_url).toContain("property=" + property)
            return Response.json({ checkout_url: "https://sandbox.test/pay" })
          case "/v1/orders/ORD123":
            return Response.json({
              id: "ORD123",
              type: "online",
              user_id: "42",
              external_reference: reference,
              currency: "ARS",
              total_amount: amount + ".00",
              created_date: new Date(Date.now() + 1000).toISOString(),
              status:
                paymentStatus === "approved"
                  ? "processed"
                  : paymentStatus === "rejected"
                    ? "failed"
                    : paymentStatus,
              transactions: {
                payments: [
                  {
                    id: "PAY123",
                    amount: amount + ".00",
                    status: paymentStatus === "approved" ? "processed" : paymentStatus,
                    status_detail: statusDetail || undefined,
                    refunded_amount: String(refunded),
                  },
                ],
              },
            })
          case "/checkout/preferences":
            expect(orders).toBe(false)
            expect(new Headers(init.headers).get("Authorization")).toBe("Bearer sensitive")
            expect(input.items[0]).toMatchObject({ currency_id: "ARS", unit_price: amount })
            reference = input.external_reference
            return Response.json({ sandbox_init_point: "https://sandbox.test/pay" })
          case "/v1/payments/123":
            return Response.json({
              id: 123,
              status: paymentStatus,
              date_created: new Date(Date.now() + 1000).toISOString(),
              live_mode: false,
              collector_id: 42,
              currency_id: "ARS",
              transaction_amount: amount,
              transaction_amount_refunded: refunded,
              status_detail: statusDetail,
              external_reference: reference,
            })
          case "/rest/v1/rpc/mp_rejected":
            await db.query("select mp_rejected($1,$2,$3,$4)", [
              input.p_property,
              input.p_collector,
              input.p_reference,
              input.p_created,
            ])
            return Response.json(null)
          case "/rest/v1/rpc/mp_adjustment":
            await db.query("select mp_adjustment($1,$2,$3,$4,$5,$6)", [
              input.p_property,
              input.p_collector,
              input.p_reference,
              input.p_payment,
              input.p_amount,
              input.p_state,
            ])
            return Response.json(null)
          case "/rest/v1/rpc/mp_credit":
            await db.query("select mp_credit($1,$2,$3,$4,$5)", [
              input.p_property,
              input.p_collector,
              input.p_reference,
              input.p_payment,
              input.p_amount,
            ])
            return Response.json("ok")
          case "/rest/v1/rpc/claim_mail_for_delivery":
            return Response.json(
              (await db.query("select * from claim_mail_for_delivery()")).rows,
            )
          case "/rest/v1/rpc/push_targets":
            return Response.json([])
          case "/emails":
            expect(input.reply_to).toBe("owner@example.test")
            if (input.subject.startsWith("Revisar pago")) {
              expect(input.to).toEqual(["owner@example.test"])
              alerts.push(input.text)
            }
            if (input.to[0] === "ana@example.test") {
              if (input.subject.startsWith("Confirmación"))
                expect(input.html).toContain("Código de reserva")
              sent.push(input.text)
            }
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
    const token = await hold()
    const response = await post({
      action: "preference",
      token,
      gift: gift
        ? { p: property, buyer_email: "buyer@example.test", for_name: "Ana", pesos: amount }
        : undefined,
    })
    if (failure) throw failure
    expect(await response.json()).toEqual({
      checkout: "https://sandbox.test/pay",
      ...(gift ? {} : { reference }),
    })
    config.MP_API = orders ? "preferences" : "orders"
    const id = orders ? "ORD123" : "123"
    const signature = createHmac("sha256", "test")
      .update("id:" + id.toLowerCase() + ";request-id:abc;ts:123;")
      .digest("hex")
    const notify = (hash: string) =>
      handle(
        new Request(
          "https://db.test/functions/v1/payments?data.id=" + id + "&property=" + property,
          {
            method: "POST",
            headers: { "x-request-id": "abc", "x-signature": "ts=123,v1=" + hash },
          },
        ),
        env,
      )
    const resultFor = async (slug = "alma-calma") =>
      (
        await db.query<{ result: Record<string, unknown> }>("select mp_result($1,$2) result", [
          reference,
          slug,
        ])
      ).rows[0].result
    expect((await notify("bad")).status).toBe(401)
    expect(await resultFor("otra-sede")).toBeNull()
    if (!gift) {
      expect(await resultFor()).toMatchObject({ status: "pending", paid: "0" })
      for (const state of ["pending", "expired"]) {
        paymentStatus = state
        expect((await notify(signature)).status).toBe(200)
        expect(await resultFor()).toMatchObject({ status: "pending", paid: "0" })
      }
      paymentStatus = "rejected"
      expect((await notify(signature)).status).toBe(200)
      expect(await resultFor()).toMatchObject({ status: "rejected" })
      paymentStatus = "approved"
    }
    for (let i = 0; i < 2; i++) {
      const result = await notify(signature)
      if (failure) throw failure
      expect(result.status).toBe(200)
      await post({ action: "mail" })
      if (failure) throw failure
    }
    if (!gift) {
      const result = await resultFor()
      expect(Object.keys(result).sort()).toEqual([
        "balance",
        "code",
        "end",
        "name",
        "paid",
        "start",
        "status",
        "unit",
      ])
      expect(result).toMatchObject({
        status: "confirmed",
        paid: "4800000",
        balance: "19200000",
        start: "2099-05-22",
        end: "2099-05-25",
      })
      // Ni otra cuenta ni un importe distinto deben generar avisos.
      await db.query("select mp_adjustment($1,'otra',$2,'123',4800000,'refunded')", [
        property,
        reference,
      ])
      await db.query("select mp_adjustment($1,'42',$2,'123',1,'refunded')", [
        property,
        reference,
      ])
      expect((await db.query("select * from private.mp_adjustments")).rows).toEqual([])
      for (const [state, label] of [
        ["approved", "una devolución parcial"],
        ["refunded", "una devolución del pago"],
        ["charged_back", "un contracargo"],
      ]) {
        paymentStatus = state
        refunded = state === "approved" ? 100 : 0
        const previous = alerts.length
        for (let i = 0; i < 2; i++) {
          expect((await notify(signature)).status).toBe(200)
          await post({ action: "mail" })
          if (failure) throw failure
        }
        if (state === "approved") {
          refunded = 0
          statusDetail = "partially_refunded"
          expect((await notify(signature)).status).toBe(200)
          await post({ action: "mail" })
          if (failure) throw failure
          statusDetail = ""
        }
        expect(alerts).toHaveLength(previous + 1)
        expect(alerts[previous]).toContain(label)
        expect(alerts[previous]).toContain(
          "pago " + (orders ? "PAY123" : "123") + " de la reserva " + result.code,
        )
        expect(await resultFor()).toEqual(result)
      }
      expect(
        (await db.query("select state from private.mp_adjustments order by state")).rows,
      ).toEqual([
        { state: "charged_back" },
        { state: "partially_refunded" },
        { state: "refunded" },
      ])
    }
    if (gift) {
      expect(await resultFor()).toBeNull()
      expect(
        (await db.query("select status from message_log where event='Tu regalo'")).rows,
      ).toEqual([{ status: "sent" }])
      await db.query("select redeem($1,code) from vouchers", [token])
      expect((await db.query("select balance::int from vouchers")).rows).toEqual([
        { balance: 1200000 },
      ])
      await post({ action: "mail" })
    }
    expect(sent).toEqual([expect.stringContaining("Hola Ana, saldo $ 192.000")])
    expect(
      (
        await db.query(
          "select b.status,p.status paid from bookings b join payments p on b.id=p.booking_id",
        )
      ).rows,
    ).toEqual([{ status: "confirmed", paid: gift ? "paid" : "approved" }])
    expect(
      (await db.query("select status from message_log where event='Confirmación'")).rows,
    ).toEqual([{ status: "sent" }])
  },
)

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
    await db.query("select mp_adjustment($1,'42',$2,'123',4800000,'refunded')", [
      property,
      rows[0].ref,
    ])
    expect((await db.query("select * from private.mp_adjustments")).rows).toEqual([])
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
it("activa un regalo una sola vez y conserva el remanente tras canjear la seña", async () => {
  await db.query("insert into mp_accounts values ($1,'42','cipher',now())", [property])
  const token = await hold()
  await db.query("select gift_order($1,'buyer@example.test','Ana',60000)", [property])
  await db.exec("select mp_credit(property_id,collector,reference,'987',amount) from vouchers")
  for (let i = 0; i < 2; i++) await db.query("select redeem($1,code) from vouchers", [token])
  await db.exec("select mp_credit(property_id,collector,reference,'987',amount) from vouchers")
  expect((await db.query("select balance::int from vouchers")).rows).toEqual([
    { balance: 1200000 },
  ])
  expect((await db.query("select status from bookings")).rows).toEqual([
    { status: "confirmed" },
  ])
  expect((await db.query("select amount::int from payments")).rows).toEqual([
    { amount: 4800000 },
  ])
})

it("check-in único y check-out con tablero restringido a limpieza", async () => {
  await db.query("insert into mp_accounts values ($1,'42','cipher',now())", [property])
  const token = await hold()
  await db.query("select mp_checkout($1)", [token])
  await db.exec(`select mp_credit(property_id,mp_collector,mp_reference,'123',4800000) from private.checkouts;
 select visit_link(arrival,'{"rules":"on","dni":"12345678,98765432","signature":"data:image/png;base64,abc","time":"16:00"}') from private.visits;
 insert into auth.users(id) values ('20000000-0000-4000-8000-000000000002');
 insert into members(property_id,user_id,role) values ('${property}','20000000-0000-4000-8000-000000000002','housekeeping');
 set local role authenticated;
 set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000001"}';
 select panel_apply(property_id,jsonb_build_object('id',id,'version',version,'action','checkin')) from bookings;
 select panel_apply(property_id,jsonb_build_object('id',id,'version',version,'action','checkout')) from bookings;
 set local request.jwt.claims='{"sub":"20000000-0000-4000-8000-000000000002"}';`)
  expect(
    (await db.query("select name from cleaning_board($1) where status='dirty'", [property]))
      .rows,
  ).toEqual([{ name: "B1" }])
  for (const table of ["guests", "bookings", "checkins", "payments", "message_log", "units"])
    expect((await db.query("select * from " + table)).rows).toEqual([])
  await db.exec("reset role")
  expect((await db.query("select arrival from private.visits")).rows).toEqual([
    { arrival: null },
  ])
})

it("notifica en orden y avanza tras dos horas sin duplicar el resumen semanal", async () => {
  await db.exec(`update properties set whatsapp='5491100000000';
 insert into waitlist(property_id,check_in,check_out,guests,contact,created_at)
 select id,'2099-05-22','2099-05-25',2,i||'@example.test',now()+i*interval '1 minute'
 from properties cross join generate_series(1,2) i;`)
  const token = await hold()
  await db.query("select finish_checkout($1,'whatsapp')", [token])
  await db.exec("update bookings set status='cancelled';select private.next_waiting()")
  expect(
    (await db.query("select contact from waitlist where notified_at is not null")).rows,
  ).toEqual([{ contact: "1@example.test" }])
  await db.exec(
    "update waitlist set notified_at=now()-interval '121 minutes' where notified_at is not null;select private.next_waiting();select private.weekly();select private.weekly()",
  )
  expect(
    (
      await db.query(
        "select recipient from message_log where event='Se liberó lugar' order by recipient",
      )
    ).rows,
  ).toEqual([{ recipient: "1@example.test" }, { recipient: "2@example.test" }])
  expect(
    (await db.query("select recipient from message_log where event='Resumen semanal'")).rows,
  ).toEqual([{ recipient: "owner@example.test" }])
})
it("la venta externa consume cupo sin exceder la capacidad", async () => {
  await db.exec(`insert into extras(property_id,kind,name,price) select id,'slot','Yoga',200000 from properties;
 insert into extra_slots(property_id,extra_id,starts_at,capacity) select property_id,id,now()+interval '1 day',2 from extras;
 select reserve_experience(property_id,id,2,'yoga@example.test') from extra_slots`)
  expect((await db.query("select amount::int from experience_sales")).rows).toEqual([
    { amount: 400000 },
  ])
  await expect(
    db.exec(
      "select reserve_experience(property_id,id,1,'other@example.test') from extra_slots",
    ),
  ).rejects.toThrow("Sin cupo")
})
it.each([2, 5])("reseña de %i puntos: se publica y siempre ofrece Google", async (score) => {
  await db.exec(`update properties set review_url='https://g.page/example';
 insert into guests(property_id,name,email) select id,'Ana','ana@example.test' from properties;
 insert into bookings(property_id,guest_id,code,status,check_in,check_out,total,deposit,balance)
 select property_id,id,'A','completed',d-3,d-1,10000,2000,0 from guests cross join
 (select (now() at time zone 'America/Argentina/Cordoba')::date d) x;
 select private.reminders();select private.reminders();`)
  expect((await db.query("select max_uses from coupons")).rows).toEqual([{ max_uses: 1 }])
  const result = await db.query("select visit_link(review,$1) as result from private.visits", [
    { rating: score, feedback: "Prueba" },
  ])
  expect(result.rows).toEqual([{ result: { url: "https://g.page/example" } }])
  expect(
    (await db.query("select recipient from message_log where event='Nueva reseña'")).rows,
  ).toHaveLength(1)
  expect((await db.query("select rating,author,body from reviews")).rows).toEqual([
    { rating: score, author: "Ana", body: "Prueba" },
  ])
})
