import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { readFileSync, readdirSync } from "node:fs"
import { expect, it } from "vitest"
import {
  parametros,
  type DatosPlantilla,
  type PlantillaPrueba,
} from "../supabase/functions/whatsapp-bot/templates"

it("selecciona el cuerpo según el estado del prospecto y excluye la prueba activa", async () => {
  const db = new PGlite({ extensions: { btree_gist } })
  try {
    for (const file of [
      "tests/bootstrap.sql",
      ...readdirSync("supabase/migrations")
        .sort()
        .map((f) => "migrations/" + f),
    ])
      await db.exec(readFileSync("supabase/" + file, "utf8"))
    await db.exec(`
      insert into leads(whatsapp,nombre_contacto,nombre_alojamiento,bot_estado)
      values ('+5493510000001','Ana María','El Sol','{}'),
             ('+5493510000002',null,null,'{"paso":"nombre"}'),
             ('+5493510000003','Eva','El Río','{}');
      update leads set etapa='prueba_activa', trial_inicio='2027-01-01',trial_fin='2027-01-16'
        where nombre_contacto='Eva';
      insert into lead_eventos(lead_id,tipo) select id,'motor_visto' from leads;
      insert into lead_mensajes(lead_id,autor,direccion,texto,created_at)
        select id,'lead','in','Hola','2027-01-01 10:00-03' from leads;
      insert into lead_mensajes(lead_id,autor,direccion,texto,created_at)
        select id,'bot','out','Demo','2027-01-01 11:00-03' from leads;`)
    const { rows } = await db.query<DatosPlantilla & { nombre: PlantillaPrueba }>(`
      select c.nombre,l.nombre_contacto,l.nombre_alojamiento,l.trial_fin
      from private.wa_plantillas('2027-01-04 10:00-03') c join leads l on l.id=c.lead
      order by l.whatsapp`)
    expect(rows.map((r) => [r.nombre, parametros(r.nombre, r)])).toEqual([
      ["seguimiento_prueba", ["Ana", "El Sol"]],
      ["alta_incompleta", ["buenas"]],
    ])
  } finally {
    await db.close()
  }
}, 30000)
