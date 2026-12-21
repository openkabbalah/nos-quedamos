# Auditoría de reservas, pagos y disponibilidad · diciembre de 2026

Base revisada en `main` al commit `43a6abd`. Los casos usan la sede ficticia y los importes de `supabase/seed.sql`. Las pruebas de base se hicieron en PGlite efímero, sin conexión a ningún proyecto Supabase. Seguimiento sobre `9eb71f0`. Se agregaron cuatro migraciones iniciales y dos para M1 y M5, probadas únicamente en la base efímera. Para activar los cambios, aplicarlas en orden antes de desplegar el panel.

## Riesgo alto

### A1 · Un iCal incompleto libera noches ocupadas — corregido

**Archivo** · `supabase/migrations/20261224100000_ical_detalle.sql`, función `private.ical_apply`. También afecta la sincronización automática.

**Reproducción verificada** · En una base descartable, conectar B1 a un feed de Airbnb. Llamar a `ical_feed_apply` con un VCALENDAR completo, un VEVENT con UID, entrada dentro de 12 días y salida dentro de 14. Comprobar un bloqueo. Repetir con el mismo feed y solo estas tres líneas.

```text
BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
```

Antes, la segunda llamada borraba el bloqueo e informaba cero eventos. El panel también podía entregar un fragmento de una descarga grande.

**Corrección** · `20261230100000_ical_completo.sql` valida el documento completo antes de borrar bloqueos. Exige componentes balanceados, UID, inicio y fin válidos en cada VEVENT. La sincronización manual y la automática conservan el lote anterior y exponen el error en Panel → Plan. El panel descarta respuestas parciales y detiene la lectura al superar 2.000.000 de caracteres. Un calendario válido sin eventos sí libera las noches. Pruebas en `supabase/tests/ical_detalle.sql` y `lib/plan.test.ts`.

### A2 · Una llegada vendible queda oculta — corregido

**Archivo** · `supabase/migrations/20261213031000_publica.sql`, función `booking_calendar`.

**Reproducción verificada** · Con el inventario inicial y mínimos de una noche, crear un plan directo y marcar `closed_departure=true` el 02/02/2099 en todos los tipos. Consultar febrero sin llegada. Antes faltaba el 01/02, aunque `quote` del 01/02 al 03/02 para dos adultos devuelve dos opciones. Para decidir si ofrece la llegada, el calendario solo intentaba una noche y los mínimos configurados.

**Corrección** · `20261230101000_calendario_entradas.sql` calcula las reglas por tipo y busca la primera salida permitida hasta el límite público de 366 noches. Acumula el mayor mínimo de las noches recorridas, respeta las restricciones de llegada y corta al encontrar una noche cerrada o sin precio. Exige una misma unidad disponible durante todo el intervalo. Si ninguna cubre la primera salida válida, extender la estadía tampoco sirve. Con entrada elegida se conserva la validación exacta de `quote_types`. Regresión en `supabase/tests/quote.sql`.

**Medición local** · PGlite con la sede inicial ampliada a 10 tipos, 104 unidades, 3.970 tarifas diarias y 3.120 bloqueos de una noche cada diez días. Desde el 01/02/2099, mínimo de dos noches y salida cerrada cada cuatro días desde el 02/02. Tras `ANALYZE` y una consulta de calentamiento por versión, la mediana de cinco consultas sin entrada fue 197 ms antes (24 llegadas) y 24 ms después (31 llegadas). El calendario devuelve 31 días desde la fecha inicial, incluidos los primeros días de marzo. Los tiempos dependen del entorno.

### A3 · Un borrador puede tomar inventario — corregido en la acción pública y la RPC

**Archivos** · `app/(public)/[slug]/actions.ts`, `lib/auditoria.test.ts`, `e2e/database.mjs`.

**Reproducción verificada** · En una sede ficticia en borrador con WhatsApp y tarifas, usar una referencia válida y datos de contacto de prueba. Antes, la acción enviaba el pedido aunque la página no estuviera publicada. Ahora exige una propiedad activa antes de abrir el checkout. La prueba confirma que no se llama a la RPC si falta la sede activa.

**Corrección en la RPC** · `20261230102000_checkout_activo.sql` verifica `status = 'active'` dentro de `begin_checkout_core` después de bloquear la propiedad y antes de consumir cupones o escribir huéspedes y reservas. En `supabase/tests/checkout.sql` se obtiene una cotización de demo, se cambia la propiedad a borrador y se comprueba el rechazo del checkout. `demos.sql` mantiene la cobertura de la demo.

## Riesgo medio

### M1 · Una seña teórica impide acortar una reserva sin pagos — corregido

**Archivo** · `supabase/migrations/20261223100000_descuento_reprogramar.sql`, función `private.reschedule`.

**Decisión aplicada** · `20261231100000_reprogramar_sena.sql` recalcula la seña sin cobros efectivos sobre el nuevo total con el porcentaje vigente del alojamiento, redondeo a $100 y tope en el total. Si ya se cobró, conserva la seña hasta ese tope y descuenta únicamente pagos `paid` y `approved` del saldo. Rechaza un importe inferior a lo cobrado. Los comprobantes pendientes conservan su monto y quedan para revisión manual.

**Prueba** · En `supabase/tests/descuento_reprogramar.sql`, con $119.999,90 por noche, promoción del 10 % desde cinco noches y seña del 20 %, la seña pasa de $151.200 por siete noches a $24.000 por una o $72.000 por tres. También se prueban el tope, los pagos parciales y el rechazo de una reducción por debajo del cobro efectivo.

### M2 · Abonos con fracciones de centavo — corregido

**Archivos** · `lib/platform/billing.ts`, `supabase/functions/_shared/amount.ts`, `supabase/functions/payments/service.ts`. Prueba en `lib/auditoria.test.ts`.

Simular un pago aprobado de 48999.999 ARS. La conciliación pedía confirmar 4.900.000 centavos. También aceptaba una cadena numérica. Ahora se validan importes positivos con hasta dos decimales y se convierten con enteros. El mismo conversor se usa para señas. Los importes detectados se simularon, no hay evidencia de cobros reales afectados.

### M3 · Vencimiento desplazado un día — corregido

**Archivos** · `app/(platform)/admin/page.tsx` y `lib/admin-dates.test.ts`. Renderizar el superadmin con vencimiento `2027-01-01T02:59:59Z`. Mostraba 1 de enero, en Córdoba corresponde 31 de diciembre. Se corrigieron también las fechas de solicitud de Pro y del precio fundador. El instante de vencimiento sigue intacto.

### M4 · El check-in online puede cerrarse tres horas antes — corregido

**Corrección** · `20261230103000_fechas_cordoba.sql` usa la fecha de `America/Argentina/Cordoba` en `stay_summary`, `visit_link` y en los conteos y la clave de envío de `private.weekly`. Los cobros mantienen su intervalo móvil de siete días. En `supabase/tests/resenas.sql`, con sesión UTC y salida el 01/01/2027, el resumen y el enlace siguen disponibles a la 01:00 UTC (22:00 del 31/12 en Córdoba) y cierran a las 03:00 UTC. El correo semanal usa el 31/12.

### M5 · Devoluciones posteriores a la acreditación — corregido con revisión manual

**Decisión aplicada** · `supabase/functions/payments/service.ts` y `20261231101000_mp_ajustes_manuales.sql` registran una sola vez por pago acreditado y estado cada devolución parcial, devolución total o contracargo. La RPC comprueba propiedad, cuenta, referencia, pago e importe original. En la misma transacción encola un correo por dueño con número de pago y código de reserva. El dueño debe revisar Mercado Pago y ajustar la reserva a mano. No se alteran pagos, saldos ni fechas. El circuito de `refund_pending` sigue separado.

**Prueba** · `lib/payments.test.ts` repite el webhook firmado con respuestas simuladas del proveedor y comprueba el registro, el correo y la reserva sin cambios. Aplicar ambas migraciones en orden y después redesplegar `payments`.

## Riesgo bajo

| Hallazgo                                   | Archivo                           | Estado    | Reproducción                                                                                                                                                                                       |
| ------------------------------------------ | --------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| B1 · Sugerencia de feriado un peso menor   | `app/(panel)/panel/operations.ts` | Corregido | Base $6.570 más 15 %. Antes sugería $7.555 por coma flotante. Ahora redondea $7.555,50 a $7.556 con enteros.                                                                                       |
| B2 · Presupuesto de grupo no representable | `app/(panel)/panel/operations.ts` | Corregido | Enviar como pesos el mayor entero seguro de JS. Al convertir a centavos se perdía precisión. Se rechaza antes de escribir.                                                                         |
| B3 · Salida fuera del máximo               | `app/(public)/[slug]/actions.ts`  | Corregido | Con llegada el 01/01/2028 el calendario ofrecía el 02/01/2029 y luego fallaba la búsqueda. Se conserva el día 366 y se excluye el 367.                                                             |
| B4 · CSV inválido llega hasta PostgreSQL   | `lib/platform/csv.ts`             | Corregido | Importar 29/02/2027, salida igual al ingreso, estadía mayor a 3650 noches o pago de $100,01 para total $100. El importador ahora rechaza antes de la RPC. La base ya impedía persistir esas filas. |

Pruebas de B1 a B3 en `lib/auditoria.test.ts` y de B4 en `lib/platform/csv.test.ts`.

## Controles y límites

- **Precio**. Se verificaron prioridad día, temporada, fin de semana y base, mínimos, recargo por huésped, mascotas, extras, mejor promoción, cupón acumulable sobre el neto y descuento máximo. La cotización vigente calcula la seña sobre alojamiento neto sin adicionales, redondea a $100 y aplica el tope del alojamiento neto. El texto general de `docs/producto.md` habla del total. Confirmar ese criterio antes de cambiar la fórmula.
- **Canales**. Panel y ficha impresa usan centavos y el correo recibe valores formateados por `private.pesos`. El PDF de regalo de `app/regalo/[token]/route.ts` recibe montos en pesos enteros limitados por `gift_order`. Revisión de código, sin cotejo visual de documentos reales. Se compararon los cuatro precios de planes regulares y fundadores entre SQL, panel y landing.
- **Fechas**. Estadías con salida exclusiva, bisiesto y cambio de año. El checkout recibe los turnos ya convertidos a Córdoba por SQL. Prueba de 15 días, bloqueo de escritura al vencimiento y siete días de gracia de página pública revisados en `platform.sql`. Un hold vencido se libera. Una reserva pendiente de verificación por transferencia o WhatsApp sigue ocupando hasta que se resuelva. El plazo del hold no le corresponde.
- **Stock y permisos**. Se comprobó RLS habilitada en tablas públicas con `property_id`, aislamiento entre sedes, cancelaciones, bloqueos, unidades fuera de servicio, capacidad y conflictos de iCal. Con dos intentos sobre la última unidad se creó un solo hold y los importes enviados por el cliente se ignoraron. PGlite serializa las consultas en una conexión. Queda pendiente ensayar dos sesiones PostgreSQL independientes. Se revisaron el bloqueo de propiedad y la exclusión GiST en `private.occupancy`.
- **Pagos**. Se verificaron firma, rechazo de campos inválidos, repetición de webhook y pago tardío con y sin cupo. No se enviaron pagos ni mensajes reales.
- **Pruebas adicionales**. Se ejecutaron las 15 suites de `supabase/tests` en memoria con bootstrap, las migraciones y dos cargas de la semilla, en el orden de CI. Para repetir las regresiones automatizadas usar `npm test`. El flujo web se cubre con `playwright test e2e/booking.spec.ts` después del build.
