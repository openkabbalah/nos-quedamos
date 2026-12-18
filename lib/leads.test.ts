import { PGlite } from "@electric-sql/pglite"
import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { filtrar, alertas } from "./leads"
const row = {
  nombre_contacto: "José",
  nombre_alojamiento: "El Sol",
  localidad: "Córdoba",
  whatsapp: "+5493510000000",
  etapa: "nuevo" as const,
}
it("combina filtros y busca sin tildes ni separadores", () => {
  for (const q of ["jose", "sol", "cordoba", "+54 9 (351)"])
    expect(filtrar([row], "nuevo", q)).toHaveLength(1)
  expect(filtrar([row], "cliente", "sol")).toHaveLength(0)
})
it("respeta el límite de 24 horas", () => {
  const l = {
    ...row,
    id: "a",
    origen: "bot",
    created_at: "2026-12-01",
    ultimo_contacto: null,
    proximo_seguimiento: null,
    trial_fin: null,
    pendiente_desde: "2026-12-01",
  }
  expect(alertas(l, Date.parse("2026-12-02"))).toBe("")
  expect(alertas(l, Date.parse("2026-12-02") + 1)).toContain("24 h")
})
it("lead_set_etapa controla permisos, 15 días locales, cron e idempotencia", async () => {
  const db = new PGlite()
  try {
    const sql = (name: string) => readFileSync("supabase/" + name + ".sql", "utf8")
    const permisos = sql("migrations/20261213012000_permisos")
    await db.exec(
      sql("tests/bootstrap") +
        "create schema private; grant usage on schema private to authenticated; create table properties(id uuid primary key);" +
        permisos.slice(0, permisos.indexOf("$$;") + 3) +
        sql("migrations/20261220100000_leads"),
    )
    await db.exec(`set role authenticated; set request.jwt.claims='{"app_metadata":{"role":"superadmin"}}';
 insert into leads(whatsapp) values ('+5493510000000');
 select lead_set_etapa(id,'prueba_activa') from leads;
 select lead_set_etapa(id,'prueba_activa') from leads;`)
    const rows = async (s: string) => (await db.query(s)).rows
    expect(
      await rows(
        "select trial_inicio=(now() at time zone 'America/Argentina/Cordoba')::date as hoy,trial_fin-trial_inicio as dias from leads",
      ),
    ).toEqual([{ hoy: true, dias: 15 }])
    await db.exec(`insert into lead_mensajes(lead_id,direccion,autor,texto,wamid) select id,'in','lead','hola','uno' from leads;
 insert into lead_mensajes(lead_id,direccion,autor,texto,wamid) select id,'in','lead','hola','uno' from leads on conflict do nothing;
 update leads set trial_fin=trial_inicio+3; reset role; select private.lead_vencimientos(); select private.lead_vencimientos(); set role authenticated;`)
    expect(
      await rows("select etapa,pendiente_desde is not null as pendiente from lead_lista"),
    ).toEqual([{ etapa: "por_vencer", pendiente: true }])
    expect(await rows("select id from lead_eventos where tipo='etapa'")).toHaveLength(2)
    expect(await rows("select id from lead_mensajes")).toHaveLength(1)
    await db.exec("set request.jwt.claims='{}'")
    for (const t of ["leads", "lead_mensajes", "lead_eventos", "lead_lista"])
      expect(await rows("select id from " + t)).toEqual([])
    await expect(
      rows("select lead_set_etapa(gen_random_uuid(),'cliente')"),
    ).rejects.toMatchObject({ code: "42501" })
    await db.exec("reset role; set role anon")
    await expect(rows("select id from leads")).rejects.toMatchObject({ code: "42501" })
  } finally {
    await db.close()
  }
}, 20000)
