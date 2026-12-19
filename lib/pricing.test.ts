import { readFileSync, readdirSync } from "node:fs"
import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { beforeAll, afterAll, beforeEach, afterEach, expect, it, vi } from "vitest"
import { quote, type QuoteRequest } from "./pricing"

vi.mock("server-only", () => ({}))
vi.mock("./supabase/config", () => ({ supabaseUrl: "http://localhost:54321" }))
const db = new PGlite({ extensions: { btree_gist } })
const propertyId = "10000000-0000-4000-8000-000000000001"
const standard = "10000000-0000-4000-8000-000000000003"
const superior = "10000000-0000-4000-8000-000000000004"
const request: QuoteRequest = {
  propertyId,
  checkIn: "2099-05-22",
  checkOut: "2099-05-25",
  adults: 2,
  children: 0,
  babies: 0,
  pets: 0,
  extras: [],
}

beforeAll(async () => {
  vi.stubEnv("SUPABASE_SECRET_KEY", "test")
  const migrations = readdirSync("supabase/migrations")
    .sort()
    .map((name) => "migrations/" + name)
  for (const file of ["tests/bootstrap.sql", ...migrations, "seed.sql"]) {
    await db.exec(readFileSync("supabase/" + file, "utf8"))
  }
  // Sustituimos solo el transporte HTTP de PostgREST. PostgreSQL ejecuta las migraciones reales.
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    expect(String(url)).toContain("/rest/v1/rpc/quote")
    const args = JSON.parse(String(init.body))
    const { rows } = await db.query<{ result: unknown }>(
      "select public.quote($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as result",
      [
        args.p_property,
        args.p_check_in,
        args.p_check_out,
        args.p_adults,
        args.p_children,
        args.p_babies,
        args.p_pets,
        JSON.stringify(args.p_extras),
        args.p_coupon,
        args.p_guest_id,
      ],
    )
    return Response.json(rows[0].result)
  })
}, 30000)
beforeEach(async () => {
  await db.exec("begin")
})
afterEach(async () => {
  await db.exec("rollback")
})
afterAll(async () => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  await db.close()
})

it("combina dos unidades para cinco personas y respeta el stock físico", async () => {
  const options = await quote({ ...request, children: 3, babies: 1 })
  expect(options).toHaveLength(2)
  expect(options[0].units.map((u) => u.quantity)).toEqual([1, 1])
  expect(options[0].total).toBe(60000000n)
  expect(options[1].units[0]).toMatchObject({ typeId: superior, quantity: 2 })
  expect(await quote({ ...request, adults: 13 })).toEqual([])
})

it("aplica solo la mejor promoción a cinco noches y redondea la seña a $100", async () => {
  await db.exec(`
    update unit_types set base_price=8005555 where id='${standard}';
    insert into promotions(property_id,name,kind,percent,conditions) values
      ('${propertyId}','Cinco noches','long_stay',10,'{"min_nights":5}'),
      ('${propertyId}','Anticipación','early',8,'{"min_days":30}');`)
  const [option] = await quote({ ...request, checkOut: "2099-05-27" })
  expect(option.promotion).toMatchObject({ name: "Cinco noches", discount: 4002778n })
  expect(option.total).toBe(36024997n)
  expect(option.deposit).toBe(7200000n)
  expect(option.balance).toBe(28824997n)
  expect((await quote(request))[0].promotion?.name).toBe("Anticipación")
})

it("evalúa el mínimo del cupón sobre las noches antes de descontar", async () => {
  await db.exec(`insert into coupons(property_id,code,minimum_amount,amount)
    values ('${propertyId}','MIN',24000000,2000000)`)
  const full = { ...request, coupon: "MIN" }
  expect((await quote({ ...full, checkOut: "2099-05-24" }))[0]).toMatchObject({
    couponStatus: "ineligible",
    coupon: null,
    total: 16000000n,
  })
  expect((await quote(full))[0]).toMatchObject({ couponStatus: "applied", total: 22000000n })
})

const plan = "10000000-0000-4000-8000-000000000005"
const setupPlan = `insert into rate_plans(id,property_id,name) values ('${plan}','${propertyId}','Directa');`
it("en un fin de semana largo prioriza día, temporada y base y exige la estadía mínima", async () => {
  await db.exec(`${setupPlan}
    insert into holidays(property_id,day,name,long_weekend) values ('${propertyId}','2099-05-25','25 de Mayo',true);
    update unit_types set weekend_price=9000000 where id='${standard}';
    insert into seasons(property_id,unit_type_id,name,starts_on,ends_on,price,min_nights,arrival_days)
      values ('${propertyId}','${standard}','Mayo','2099-05-23','2099-05-24',10000000,3,'{5,6}');
    insert into rates(property_id,unit_type_id,rate_plan_id,day,price)
      values ('${propertyId}','${standard}','${plan}','2099-05-23',11000000);`)
  const options = await quote({ ...request, checkOut: "2099-05-26" })
  const option = options.find((o) => o.units[0].typeId === standard)!
  expect(option.units[0].nightly).toEqual([
    { date: "2099-05-22", price: 9000000n, source: "weekend" },
    { date: "2099-05-23", price: 11000000n, source: "day" },
    { date: "2099-05-24", price: 10000000n, source: "season" },
    { date: "2099-05-25", price: 8000000n, source: "base" },
  ])
  expect(option.lodging).toBe(38000000n)
  for (const dates of [
    { checkOut: "2099-05-24" },
    { checkIn: "2099-05-24", checkOut: "2099-05-27" },
  ]) {
    expect(
      (await quote({ ...request, ...dates })).some((o) => o.units[0].typeId === standard),
    ).toBe(false)
  }
})

it.each([
  ["closed_arrival", "2099-05-22", false],
  ["closed_departure", "2099-05-25", false],
  ["closed", "2099-05-23", false],
  ["closed", "2099-05-25", true],
] as const)("verifica %s el %s", async (flag, day, expected) => {
  await db.exec(`${setupPlan}
    insert into rates(property_id,unit_type_id,rate_plan_id,day,price,${flag})
    values ('${propertyId}','${standard}','${plan}','${day}',8000000,true);`)
  expect((await quote(request)).some((o) => o.units[0].typeId === standard)).toBe(expected)
})

it("descuenta bloqueos y holds vigentes sin rotar de unidad durante la estadía", async () => {
  await db.exec(`
    insert into blocks(property_id,unit_id,check_in,check_out)
      select property_id,id,'2099-05-22','2099-05-23' from units where name='B1';
    insert into holds(property_id,unit_id,check_in,check_out,expires_at)
      select property_id,id,'2099-05-23','2099-05-24',now()+interval '5 minutes' from units where name='B2';
    update units set cleaning_status='out_of_service' where name='B4';`)
  expect(await quote({ ...request, adults: 5 })).toEqual([])
  await db.exec("update holds set expires_at=now()-interval '1 second'")
  const options = await quote({ ...request, adults: 5 })
  expect(options).toHaveLength(1)
  expect(options[0].units.map((u) => u.available)).toEqual([1, 1])
})

it("cobra mascotas, extras y recargo por ocupación sin descontar los adicionales", async () => {
  const id = "10000000-0000-4000-8000-000000000006"
  await db.exec(`
    update properties set max_pets=2,pet_fee=150000;
    update unit_types set included_guests=2,extra_guest_price=50000 where id='${superior}';
    insert into extras(id,property_id,name,kind,price) values ('${id}','${propertyId}','Desayuno','night',100000);
    insert into promotions(property_id,name,kind,percent,conditions)
      values ('${propertyId}','Días','weekdays',10,'{"days":[5,6,7]}');`)
  const group = { ...request, adults: 3, pets: 2, extras: [{ id, quantity: 2, price: 1 }] }
  const [option] = await quote(group)
  expect(option).toMatchObject({
    lodging: 36150000n,
    petFee: 900000n,
    extrasTotal: 600000n,
    promotion: { discount: 3615000n },
    total: 34035000n,
    deposit: 6510000n,
    balance: 27525000n,
  })
  await db.exec("update properties set pet_per_night=false")
  expect((await quote(group))[0].petFee).toBe(300000n)
  expect(await quote({ ...group, pets: 3 })).toEqual([])
})

it("compara el cupón no acumulable y aplica el acumulable al neto de promoción", async () => {
  await db.exec(`
    insert into promotions(property_id,name,kind,percent,conditions)
      values ('${propertyId}','Larga','long_stay',10,'{"min_nights":2}');
    insert into coupons(property_id,code,percent) values ('${propertyId}','PLUS',5);`)
  const input = { ...request, coupon: "PLUS" }
  expect((await quote(input))[0]).toMatchObject({
    total: 21600000n,
    couponStatus: "not_better",
  })
  await db.exec("update coupons set stackable=true")
  expect((await quote(input))[0]).toMatchObject({
    total: 20520000n,
    coupon: { discount: 1080000n },
  })
  await db.exec("update coupons set stackable=false,percent=20")
  expect((await quote(input))[0]).toMatchObject({ total: 19200000n, promotion: null })
  await db.exec("update coupons set max_uses=1,uses=1")
  expect((await quote(input))[0].couponStatus).toBe("ineligible")
})

it("conserva los centavos por encima del máximo entero seguro de JavaScript", async () => {
  await db.exec("update unit_types set base_price=9007199254740993")
  expect((await quote(request))[0].total).toBe(27021597764222979n)
})

it("los bebés no ocupan plazas y la seña excluye adicionales tras ambos descuentos", async () => {
  const extra = "10000000-0000-4000-8000-000000000007"
  await db.exec(`
    update properties set max_pets=1,pet_fee=100000;
    insert into extras(id,property_id,name,kind,price) values ('${extra}','${propertyId}','Cena','stay',500000);
    insert into promotions(property_id,name,kind,percent,conditions)
      values ('${propertyId}','Larga','long_stay',10,'{"min_nights":2}');
    insert into coupons(property_id,code,amount,stackable) values ('${propertyId}','CUPON',1000000,true);`)
  const [option] = await quote({
    ...request,
    babies: 2,
    pets: 1,
    coupon: "CUPON",
    extras: [{ id: extra, quantity: 1 }],
  })
  expect(option.units).toHaveLength(1)
  expect(option.units[0]).toMatchObject({ typeId: standard, quantity: 1 })
  expect(option).toMatchObject({
    lodging: 24000000n,
    total: 21400000n,
    deposit: 4120000n,
    balance: 17280000n,
  })
})

it("audita RLS de todas las tablas públicas con property_id", async () => {
  const result =
    await db.query(`select c.relname from pg_class c join pg_attribute a on a.attrelid=c.oid
 where c.relnamespace='public'::regnamespace and c.relkind in ('r','p') and a.attname='property_id'
 and not a.attisdropped and not c.relrowsecurity`)
  expect(result.rows).toEqual([])
})

it("respeta los precios Base y Pro y los importes de fundador", async () => {
  const { prices } = await import("./plan")
  const { plans } = await import("./plans")
  for (const plan of ["base", "pro"] as const) {
    for (const founder of [false, true]) {
      const { rows } = await db.query<{ fee: string }>(
        "select private.plan_price($1,$2)::text as fee",
        [founder, plan === "pro"],
      )
      const amount = plans[plan][founder ? "founder" : "price"] * 100
      expect(rows[0].fee).toBe(String(amount))
      expect(
        founder ? (plan === "base" ? prices.founderBase : prices.founderPro) : prices[plan],
      ).toBe(amount)
    }
  }
})

it("aplica el tope del descuento sin descontar adicionales ni producir saldo negativo", async () => {
  await db.exec(`insert into promotions(property_id,name,kind,amount,conditions) values ('${propertyId}','Total','long_stay',999999999,'{"min_nights":2}');
 update properties set pet_fee=1051,max_pets=1,pet_per_night=false`)
  const [option] = await quote({ ...request, pets: 1 })
  expect(option.promotion?.discount).toBe(option.lodging)
  expect(option).toMatchObject({ deposit: 0n, total: 1051n, balance: 1051n })
})

it("respeta la salida contigua, la baja de una unidad y el bloqueo al cruzar el año", async () => {
  await db.exec(`update units set cleaning_status='out_of_service' where name<>'B1';
 insert into blocks(property_id,unit_id,check_in,check_out) select property_id,id,'2099-12-31','2100-01-02' from units where name='B1'`)
  const buscar = (checkIn: string, checkOut: string) =>
    quote({ ...request, checkIn, checkOut })
  expect(await buscar("2099-12-30", "2099-12-31")).toHaveLength(1)
  expect(await buscar("2099-12-30", "2100-01-01")).toEqual([])
  expect(await buscar("2100-01-02", "2100-01-03")).toHaveLength(1)
})

it("dos intentos con la misma cotización dejan un solo hold en la última unidad", async () => {
  await db.exec(`update units set cleaning_status='out_of_service' where name<>'B1';
 update properties set whatsapp='5490000000000'`)
  const payload = { ...request, total: "1", deposit: "0" }
  const { rows } = await db.query<{ ref: string }>(
    "select booking_options($1)->0->>'ref' ref",
    [payload],
  )
  // PGlite serializa en una conexión. La segunda consulta usa la referencia anterior.
  await db.exec(`create function pg_temp.intent(req jsonb,ref text,c jsonb) returns boolean language plpgsql as $$
 begin
   perform begin_checkout(req,ref,c);
   return true;
 exception when raise_exception then
   if sqlerrm<>'La cotización cambió' then raise; end if;
   return false;
 end $$;`)
  const attempts = await Promise.all(
    ["A", "B"].map((name) =>
      db.query<{ ok: boolean }>("select pg_temp.intent($1,$2,$3) ok", [
        payload,
        rows[0].ref,
        { name, email: name + "@example.test", phone: "+5490000000000" },
      ]),
    ),
  )
  expect(attempts.map((r) => r.rows[0].ok)).toEqual([true, false])
  const { rows: held } = await db.query(
    "select total::text,deposit::text from bookings join holds on bookings.id=holds.booking_id",
  )
  expect(held).toEqual([{ total: "24000000", deposit: "4800000" }])
})
