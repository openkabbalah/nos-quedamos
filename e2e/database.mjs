import { createHash } from "node:crypto"
import { WebSocketServer } from "ws"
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
await db.exec(
  `insert into public.blocks(property_id,unit_id,check_in,check_out,reason) select property_id,id,'2099-10-12','2099-10-15','Avisos E2E' from public.units where property_id=(select id from properties where slug='alma-calma')`,
)
const user = {
  id: "20000000-0000-4000-8000-000000000001",
  email: "panel@example.test",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
}
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url")
const token = [
  encode({ alg: "HS256", typ: "JWT" }),
  encode({ sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) + 3600 }),
  "dGVzdA",
].join(".")
await db.exec("update properties set directory_opt_in=true where slug='alma-calma'")
await db.exec(`insert into auth.users(id,email,email_confirmed_at) values ('${user.id}','${user.email}',now());
  insert into panel_tour(user_id,paso) values ('${user.id}','fin');
  insert into properties(organization_id,name,slug)
    select organization_id,'Zeta '||device,'zeta-'||device from properties cross join (values('desktop'),('mobile')) d(device) where slug='alma-calma';
  insert into members(property_id,user_id,role) select id,'${user.id}','owner' from properties;
  insert into holidays(property_id,day,name) select id,(now() at time zone 'America/Argentina/Cordoba')::date+3,'Feriado de prueba' from properties on conflict(property_id,day) do update set name=excluded.name;`)
const admin = {
  ...user,
  id: "20000000-0000-4000-8000-000000000009",
  email: "platform@example.test",
  app_metadata: { role: "superadmin" },
}
const adminToken = [
  token.split(".")[0],
  encode({
    sub: admin.id,
    role: admin.role,
    app_metadata: admin.app_metadata,
    exp: Math.floor(Date.now() / 1000) + 3600,
  }),
  "dGVzdA",
].join(".")
await db.exec(
  `insert into auth.users(id,email,email_confirmed_at) values ('${admin.id}','${admin.email}',now())`,
)
const demo = (
  await db.query(
    `select private.create_demo('{"name":"Vista Sierra","slug":"vista-sierra","whatsapp":"5491100000000","color":"#334455","types":[{"name":"Cabaña del lago","capacity":3,"base_price":6000000,"units":["C1"]}]}') as demo`,
  )
).rows[0].demo
const partners = ["desktop", "mobile"].map((device, i) => {
  const person = {
    ...user,
    id: "20000000-0000-4000-8000-00000000003" + i,
    email: device + "@partner.test",
  }
  return {
    person,
    token: [
      encode({ alg: "HS256", typ: "JWT" }),
      encode({
        sub: person.id,
        role: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
      "dGVzdA",
    ].join("."),
  }
})
for (const { person } of partners)
  await db.query("insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())", [
    person.id,
    person.email,
  ])
const procedures = {
  referral_rate: [],
  referral_available: ["candidate"],
  referral_admin: ["op", "payload"],
  referral_public: ["op", "payload"],
  referral_dashboard: ["scope", "p"],
  visit_link: ["t", "answer"],
  stay_summary: ["link", "completed"],
  mp_result: ["external_reference", "p_slug"],
  free_directory: ["filters", "skip_rows", "take_rows"],
  free_slugs: [],
  wa_aviso_previo: ["digest"],
  free_owner: ["op", "digest", "payload"],
  free_limit: ["ip", "phone"],
  free_public: ["target", "visitor"],
  free_moderate: ["action", "target", "page_no", "reviewed"],
  property_directory: ["filters"],
  directory_slugs: [],
  demo_page: ["token"],
  import_demo: ["payload"],
  platform_admin: ["op", "p", "payload"],
  panel_properties: [],
  panel_guia: ["marca"],
  panel_arranque: ["p"],
  accept_team: [],
  panel_report: ["p"],
  panel_guests: ["p"],
  save_guests: ["p", "entries", "editing"],
  panel_settings: ["p"],
  panel_plan: ["p"],
  save_setting: ["p", "section", "item", "fields", "removing"],
  panel_window: ["p", "d1", "d2"],
  panel_detail: ["p", "booking"],
  panel_apply: ["p", "cmd"],
  quote_manual: ["p", "d1", "d2", "adults", "kids", "babies", "pets"],
  cleaning_board: ["p"],
  set_cleaning: ["p", "unit", "status", "notes"],
  booking_page: ["p_slug"],
  watch_create: ["payload", "digest"],
  watch_cancel: ["digest"],
  watch_counts: ["p", "page_no"],
  booking_options: ["p_request"],
  booking_dates: ["p_property", "p_month", "p_start"],
  booking_calendar: ["p_property", "p_month", "p_start"],
  begin_checkout: ["p_request", "p_ref", "p_contact"],
  receipt_folder: ["p_token"],
  finish_checkout: ["p_token", "p_method", "p_receipt"],
}
let recoveryHash, newPassword, linkType
const server = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3100")
  res.setHeader("Access-Control-Allow-Headers", "* , authorization")
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,OPTIONS")
  if (req.method === "OPTIONS") return res.end()
  const send = (value, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" })
    res.end(JSON.stringify(value))
  }
  try {
    if (req.url === "/") return send(true)
    if (req.url.startsWith("/rest/v1/properties?") && req.method === "GET") {
      const params = new URL(req.url, "http://localhost").searchParams
      // Franja de logos de la portada.
      if (params.get("select") === "name,slug,logo_url")
        return send(
          (
            await db.query(
              "select name,slug,case when slug='alma-calma' then '/alma-calma/logo.png' end as logo_url from properties where status=$1 order by created_at",
              [params.get("status")?.slice(3)],
            )
          ).rows,
        )
      const { rows } = await db.query("select id from properties where id=$1 and status=$2", [
        params.get("id")?.slice(3),
        params.get("status")?.slice(3),
      ])
      return send(rows)
    }
    if (req.url === "/watch-count")
      return send(
        (
          await db.query(
            "select count(*)::int n from availability_watches where cancelled_at is null",
          )
        ).rows[0],
      )
    if (req.url === "/draft-avisos") {
      const token = crypto.randomUUID().replaceAll("-", "").repeat(2)
      const digest = createHash("sha256").update(token).digest("hex")
      const profile = {
        name: "Cabaña del cerro",
        capacity: 3,
        locality: "Cosquín",
        province: "Córdoba",
        price: "990000",
        photos: [],
        amenities: [],
        description: "Jardín",
        arrival: "14:00",
        departure: "11:00",
      }
      await db.query(
        "insert into leads(whatsapp,bot_activo,bot_estado) values('+5493510000111',true,$1) on conflict(whatsapp) do update set bot_estado=excluded.bot_estado",
        [JSON.stringify({ gratuito: { digest, payload: { profile } } })],
      )
      return send({ token })
    }
    if (req.url === "/demo") return send(demo)
    let body = ""
    for await (const chunk of req) body += chunk
    if (
      req.url.startsWith("/storage/v1/object/property-photos/avisos/") &&
      req.method === "POST" &&
      body.includes("image/jpeg")
    )
      return send({ Key: req.url })
    if (
      req.url.startsWith("/storage/v1/object/booking-receipts/") &&
      req.method === "POST" &&
      body.includes("%PDF-")
    ) {
      return send({ Key: req.url })
    }
    if (
      req.url.startsWith("/storage/v1/object/property-photos/") &&
      req.method === "POST" &&
      req.headers.authorization === "Bearer " + token &&
      body.includes("PNG")
    )
      return send({ Key: req.url })
    const video = req.url.match(
      /^\/storage\/v1\/object\/property-videos\/([a-f0-9-]{36}\/video\.mp4)$/,
    )
    if (
      video &&
      req.method === "POST" &&
      req.headers.authorization === "Bearer " + token &&
      req.headers["content-type"] === "video/mp4" &&
      body.includes("ftyp")
    ) {
      await db.transaction(async (tx) => {
        await tx.exec(
          `set local role authenticated;set local request.jwt.claims='{"sub":"${user.id}"}'`,
        )
        await tx.query(
          "insert into storage.objects(bucket_id,name) values('property-videos',$1)",
          [video[1]],
        )
      })
      return send({ Key: req.url })
    }
    const logo = req.url.match(
      /^\/storage\/v1\/object\/property-photos\/([a-f0-9-]{36}\/logo-\d+\.svg)$/,
    )
    if (
      logo &&
      req.method === "POST" &&
      req.headers.authorization === "Bearer " + token &&
      body.includes("<svg")
    ) {
      await db.transaction(async (tx) => {
        await tx.exec(
          `set local role authenticated;set local request.jwt.claims='{"sub":"${user.id}"}'`,
        )
        await tx.query(
          "insert into storage.objects(bucket_id,name) values('property-photos',$1)",
          [logo[1]],
        )
      })
      return send({ Key: req.url })
    }
    const args = JSON.parse(body || "{}")
    if (req.method === "POST" && req.url === "/tour/reset") {
      await db.query("delete from panel_tour where user_id=$1", [user.id])
      return send(true)
    }
    if (req.url.startsWith("/auth/v1/token") && args.email === "limit@example.test")
      return send({ message: "Too many attempts" }, 429)
    if (
      req.url.startsWith("/auth/v1/invite") &&
      [
        "staff@example.test",
        "mobile@staff.test",
        "desktop@staff.test",
        ...partners.map((x) => x.person.email),
      ].includes(args.email)
    )
      return send({ ...user, email: args.email })
    if (req.url.startsWith("/auth/v1/recover")) {
      if (args.email === "limit@example.test")
        return send({ message: "Too many requests" }, 429)
      if (
        args.email === user.email &&
        new URL(new URL(req.url, "http://localhost").searchParams.get("redirect_to"))
          .pathname === "/auth/restablecer"
      ) {
        recoveryHash = crypto.randomUUID()
        linkType = "recovery"
      }
      return send({})
    }
    if (req.method === "POST" && ["/mailbox/invite", "/mailbox/magiclink"].includes(req.url)) {
      linkType = req.url.split("/").pop()
      recoveryHash = crypto.randomUUID()
      return send(recoveryHash)
    }
    if (req.url === "/mailbox") return send(recoveryHash ?? null)
    if (req.url === "/auth/v1/verify") {
      if (!recoveryHash || args.token_hash !== recoveryHash || args.type !== linkType)
        return send({ message: "Expired" }, 403)
      recoveryHash = null
      return send({
        access_token: token,
        refresh_token: "demo",
        expires_in: 3600,
        token_type: "bearer",
        user,
      })
    }
    const platform = req.headers.authorization === "Bearer " + adminToken
    const partner = partners.find((x) => req.headers.authorization === "Bearer " + x.token)
    const login = partners.find((x) => args.email === x.person.email)
    const identity = partner?.person ?? (platform ? admin : user)
    const signedIn = !!partner || platform || req.headers.authorization === "Bearer " + token
    if (
      req.url.startsWith("/auth/v1/token") &&
      (login || [user.email, admin.email].includes(args.email)) &&
      (args.password === "demo-local" ||
        (args.email === user.email && newPassword && args.password === newPassword))
    ) {
      return send({
        access_token: login?.token ?? (args.email === admin.email ? adminToken : token),
        refresh_token: "demo",
        expires_in: 3600,
        token_type: "bearer",
        user: login?.person ?? (args.email === admin.email ? admin : user),
      })
    }
    if (req.url.startsWith("/auth/v1/token"))
      return send(
        {
          message: "Invalid credentials",
          code: "invalid_credentials",
          error_code: "invalid_credentials",
        },
        400,
      )
    if (
      req.url.startsWith("/auth/v1/user") &&
      req.method === "PUT" &&
      signedIn &&
      args.password
    ) {
      newPassword = args.password
      return send(identity)
    }
    if (req.url === "/auth/v1/user") return signedIn ? send(identity) : send({}, 401)
    if (req.url.startsWith("/auth/v1/logout")) return send({})
    if (req.url.startsWith("/rest/v1/auditoria_reservas?") && platform) {
      const { rows } = await db.transaction(async (tx) => {
        await tx.exec(
          `set local role authenticated;set local request.jwt.claims='{"sub":"${admin.id}","app_metadata":{"role":"superadmin"}}'`,
        )
        return tx.query(
          "select * from public.auditoria_reservas order by alojamiento,property_id,codigo,descripcion",
        )
      })
      res.setHeader("content-range", "*/" + rows.length)
      return send(rows)
    }
    if (req.url === "/ical-fixture" && req.method === "POST") {
      const feed = "40000000-0000-4000-8000-000000000014"
      await db.query("delete from ical_feeds where id=$1", [feed])
      if (!args.body) return send({})
      await db.query(
        "insert into ical_feeds(id,property_id,unit_id,source,url) select $1,u.property_id,u.id,'airbnb','https://example.test/cal.ics' from units u join properties p on u.property_id=p.id where p.slug='alma-calma' and u.name='B1'",
        [feed],
      )
      const { rows } = await db.query("select ical_feed_apply($1,$2) as result", [
        feed,
        args.body,
      ])
      return send(rows[0].result)
    }
    if (req.url === "/audit") {
      const { rows } = await db.query(
        "select action,actor_id from audit_log where entity='calendar' and entity_id=(select id from bookings where code=$1) order by created_at",
        [args.code],
      )
      return send(rows)
    }
    if (req.url === "/functions/v1/payments" && args.action === "preference") {
      const { rows } = await db.query(
        "update private.checkouts set accepted_at=clock_timestamp() where token=$1 and mp_rejected_at>=accepted_at and expires_at>now() returning mp_reference as reference",
        [args.token],
      )
      if (!rows.length) return send({}, 400)
      return send({
        reference: rows[0].reference,
        checkout: "https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=123-AbC",
      })
    }
    if (req.url === "/mp-retry") {
      await db.query(
        "update private.checkouts set accepted_at=clock_timestamp() where mp_reference=$1",
        [args.reference],
      )
      return send(true)
    }
    if (req.url === "/mp-test") {
      if (args.reference) {
        await db.query(
          "select mp_credit(c.property_id,c.mp_collector,c.mp_reference,c.mp_reference::text,b.deposit) from private.checkouts c join bookings b on b.id=c.booking_id where c.mp_reference=$1",
          [args.reference],
        )
        return send(true)
      }
      const { rows } = await db.query(
        `
        update private.checkouts set mp_reference=gen_random_uuid(),mp_collector='test',
          accepted_at=now(),mp_rejected_at=now()
        where token=$1 returning mp_reference as reference`,
        [args.token],
      )
      return send(rows[0])
    }
    if (req.url === "/arrival-test") {
      const { rows } = await db.query(
        "insert into private.visits(property_id,booking_id) select property_id,id from bookings where code=$1 on conflict(booking_id) do update set arrival=excluded.arrival returning arrival",
        [args.code],
      )
      return send(rows[0])
    }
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
      typeof args[key] === "object" && args[key] != null
        ? JSON.stringify(args[key])
        : args[key],
    )
    const { rows } = await db.transaction(async (tx) => {
      if (name === "property_directory") await tx.exec("set local role anon")
      else if (signedIn)
        await tx.exec(
          `set local role authenticated;set local request.jwt.claims='{"sub":"${identity.id}","app_metadata":${JSON.stringify(identity.app_metadata)},"role":"authenticated"}'`,
        )
      else
        await tx.exec(
          `set local role service_role;set local request.jwt.claims='{"role":"service_role"}'`,
        )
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
    send({ message: e.message, code: e.code }, 400)
  }
}).listen(3102, "127.0.0.1")

// Traducir cambios confirmados por PostgreSQL al protocolo de Realtime local.
const sockets = new WebSocketServer({ server, path: "/realtime/v1/websocket" })
sockets.on("connection", (socket) => {
  socket.on("message", (raw) => {
    const [join, ref, topic, event, payload] = JSON.parse(raw.toString())
    if (event === "phx_join") {
      const changes = payload.config.postgres_changes.map((rule, i) => ({
        ...rule,
        id: i + 1,
      }))
      socket.subscription = { topic, join, changes }
      socket.send(
        JSON.stringify([
          join,
          ref,
          topic,
          "phx_reply",
          { status: "ok", response: { postgres_changes: changes } },
        ]),
      )
    } else if (event === "heartbeat") {
      socket.send(
        JSON.stringify([join, ref, topic, "phx_reply", { status: "ok", response: {} }]),
      )
    }
  })
})
await db.exec(`create function private.notify_test() returns trigger language plpgsql as $$
begin
 perform pg_notify('panel_test',new.property_id::text);
 return null;
end;
$$;
create trigger emit_test after insert or update on panel_changes
 for each row execute function private.notify_test();`)
await db.listen("panel_test", (property) => {
  for (const socket of sockets.clients) {
    const sub = socket.subscription
    if (!sub || socket.readyState !== 1) continue
    const ids = sub.changes
      .filter((c) => c.table === "panel_changes" && c.filter === "property_id=eq." + property)
      .map((c) => c.id)
    if (ids.length)
      socket.send(
        JSON.stringify([
          sub.join,
          null,
          sub.topic,
          "postgres_changes",
          {
            ids,
            data: {
              schema: "public",
              table: "panel_changes",
              type: "UPDATE",
              columns: [{ name: "property_id", type: "uuid" }],
              record: { property_id: property },
              old_record: {},
              commit_timestamp: new Date().toISOString(),
            },
          },
        ]),
      )
  }
})
