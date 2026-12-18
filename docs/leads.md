# Seguimiento de pruebas

Desde **Administración → Leads** (`/admin/leads`), Fer puede crear una ficha con solo el WhatsApp internacional (signo + y código de país). El número es único. Buscá la ficha antes de repetir un alta. La lista se ordena por último contacto descendente, con los contactos pendientes al final. El CSV respeta etapa y búsqueda, protege contra fórmulas y excluye las notas y el historial.

## Operación

- **Iniciar prueba** registra hoy en Córdoba y fija el fin 15 días calendario después. Se trata del seguimiento comercial. Vincular el alojamiento no crea una cuenta ni modifica su abono.
- **Cambiar etapa** usa `lead_set_etapa(lead_id, etapa)`. Para perder un lead, **Marcar perdido** guarda el motivo junto con la etapa en una única actualización. Cambiar a otra etapa limpia el motivo. El historial registra transiciones y cambios del bot sin copiar datos de contacto.
- **Abrir en WhatsApp** abre el chat. No envía nada ni cuenta como respuesta. El seguimiento se destaca desde el día programado.
- El aviso de 24 h se mide desde el primer mensaje entrante después del último saliente. Si nunca hubo mensajes, se mide desde el alta. No se destacan clientes ni perdidos por falta de respuesta.
- Los indicadores usan el total sin filtros. Nuevos cuenta altas de las últimas 168 horas. Pruebas activas y por vencer cuentan sus etapas por separado. Conversión divide los leads en etapa cliente por el total de fichas.

## Instalación e integración

Aplicá `supabase/migrations/20261220100000_leads.sql` antes de desplegar. En Supabase verificá que pg_cron esté habilitado y exista el trabajo `lead-vencimientos` en `cron.job`. Corre a las 03:05 UTC (00:05 de Córdoba). Si se habilitó la extensión después, registrá el trabajo con el bloque de la migración. En PostgreSQL sin pg_cron se puede ejecutar como administrador de la base:

```sql
select private.lead_vencimientos();
```

Pasa las pruebas activas a por vencer cuando quedan tres días o menos, incluso si el trabajo se atrasó. Repetirlo no duplica eventos. Las vencidas quedan destacadas hasta resolverlas.

RLS usa `private.is_admin()`. No hay endpoint público de alta. La conexión del bot y del formulario externo queda del lado del servidor. Usá el WhatsApp normalizado para localizar el lead, sin sobrescribir el seguimiento. Los orígenes admitidos son anuncio, bot, manual y referido. Para formularios directos sin campaña usá manual. El bot debe consultar `bot_activo` antes de responder. Guardá los mensajes en `lead_mensajes` con dirección in para lead y out para bot o fer. Usá el wamid del proveedor con ON CONFLICT (wamid) DO NOTHING. El último contacto se actualiza automáticamente. No registres teléfonos, cuerpos de peticiones ni mensajes en logs.

## Verificación

`npx vitest run lib/leads.test.ts` ejecuta la migración con PostgreSQL embebido, prueba permisos, cambios de etapa, fechas, vencimientos, duplicados y filtros. Para revisar la interfaz, cargá una ficha de prueba, iniciá la prueba, pausá el bot y comprobá la actividad. Filtrá por etapa y verificá el CSV.
