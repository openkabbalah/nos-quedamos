# Auditoría de reservas, pagos y disponibilidad · diciembre de 2026

Base revisada en `main` al commit `43a6abd`. Los casos usan la sede ficticia y los importes de `supabase/seed.sql`. Las pruebas de base se hicieron en PGlite efímero, sin conexión a ningún proyecto Supabase. No se agregaron migraciones ni se aplicaron en entornos persistentes.

## Riesgo alto

### A1 · Un iCal incompleto libera noches ocupadas — pendiente

**Archivo** · `supabase/migrations/20261224100000_ical_detalle.sql`, función `private.ical_apply`. También afecta la sincronización automática.

**Reproducción verificada** · En una base descartable, conectar B1 a un feed de Airbnb. Llamar a `ical_feed_apply` con un VCALENDAR completo, un VEVENT con UID, entrada dentro de 12 días y salida dentro de 14. Comprobar un bloqueo. Repetir con el mismo feed y solo estas tres líneas.

```text
BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
```

El segundo resultado informa cero eventos y cero conflictos. El bloqueo anterior desaparece. El importador comprueba la cabecera y borra el lote anterior antes de distinguir un archivo truncado de un calendario vacío legítimo. El panel además recorta el cuerpo a dos millones de caracteres en `app/(panel)/panel/plan.ts`.

**Prioridad** · Migración nueva para validar la estructura completa antes de reemplazar los bloqueos, conservar el último lote válido ante errores y mostrar el fallo. Rechazar cuerpos demasiado grandes en vez de truncarlos. Probar también un calendario completo vacío que sí debe liberar las fechas.

### A2 · Una llegada vendible queda oculta — pendiente

**Archivo** · `supabase/migrations/20261213031000_publica.sql`, función `booking_calendar`.

**Reproducción verificada** · Con el inventario inicial y mínimos de una noche, crear un plan directo y marcar `closed_departure=true` el 02/02/2099 en todos los tipos. Consultar febrero sin llegada. Falta el 01/02, aunque `quote` del 01/02 al 03/02 para dos adultos devuelve dos opciones. Para decidir si ofrece la llegada, el calendario solo intenta una noche y los mínimos configurados.

**Corrección propuesta** · Migración que busque la primera salida permitida dentro de la estadía continua de cada unidad. Medir el costo con calendarios grandes. Conservar las restricciones de entrada, mínimos y cierres de cada noche.

### A3 · Un borrador puede tomar inventario — corregido en el checkout público

**Archivos** · `app/(public)/[slug]/actions.ts`, `lib/auditoria.test.ts`, `e2e/database.mjs`.

**Reproducción verificada** · En una sede ficticia en borrador con WhatsApp y tarifas, usar una referencia válida y datos de contacto de prueba. Antes, la acción enviaba el pedido aunque la página no estuviera publicada. Ahora exige una propiedad activa antes de abrir el checkout. La prueba confirma que no se llama a la RPC si falta la sede activa.

**Límite** · La RPC interna con rol de servicio todavía admite el borrador, comprobado en memoria. Para que la garantía sea atómica ante un cambio de estado entre lectura y escritura, agregarla también a `begin_checkout_core` bajo el bloqueo de propiedad en una futura migración. La demo sigue permitiendo cotizar.

## Riesgo medio

### M1 · Una seña teórica impide acortar una reserva sin pagos — pendiente

**Archivo** · `supabase/migrations/20261223100000_descuento_reprogramar.sql`, función `private.reschedule`.

**Reproducción verificada** · En el escenario de `supabase/tests/descuento_reprogramar.sql`, cambiar el primer movimiento de siete a una noche en vez de tres. Con $119.999,90 por noche y promoción del 10 % desde cinco noches, la seña inicial es $151.200. Sin pagos, la operación falla con «Importe inferior al cobrado». A tres noches el total correcto es $359.999,70 y la seña permanece en $151.200.

**Decisión** · Definir si recalcular la seña impaga o limitarla al nuevo total y qué hacer con comprobantes pendientes. La migración debe conservar los pagos efectivos y la protección contra saldos negativos.

### M2 · Abonos con fracciones de centavo — corregido

**Archivos** · `lib/platform/billing.ts`, `supabase/functions/_shared/amount.ts`, `supabase/functions/payments/service.ts`. Prueba en `lib/auditoria.test.ts`.

Simular un pago aprobado de 48999.999 ARS. La conciliación pedía confirmar 4.900.000 centavos. También aceptaba una cadena numérica. Ahora se validan importes positivos con hasta dos decimales y se convierten con enteros. El mismo conversor se usa para señas. Los importes detectados se simularon, no hay evidencia de cobros reales afectados.

### M3 · Vencimiento desplazado un día — corregido

**Archivos** · `app/(platform)/admin/page.tsx` y `lib/admin-dates.test.ts`. Renderizar el superadmin con vencimiento `2027-01-01T02:59:59Z`. Mostraba 1 de enero, en Córdoba corresponde 31 de diciembre. Se corrigieron también las fechas de solicitud de Pro y del precio fundador. El instante de vencimiento sigue intacto.

### M4 · El check-in online puede cerrarse tres horas antes — pendiente

**Archivos** · `supabase/migrations/20261216100000_experiencia.sql` y `20261213120000_resenas.sql`. Revisión de código. En una sesión UTC a las 22 de Córdoba del día previo a la salida, `current_date` ya es el día de salida. La condición `check_out > current_date` deja de cumplirse. Reproducir comparando el día de `2027-01-01T01:00:00Z` en UTC y en Córdoba. Migrar las comparaciones de fecha civil a Córdoba en resumen y validación de visita. Revisar también el resumen semanal en `20261213070000_operacion.sql`.

### M5 · Devoluciones posteriores a la acreditación — pendiente de decisión

**Archivo** · `supabase/functions/payments/service.ts`, función `webhook`. Si la consulta del pago al proveedor devuelve `refunded` o `charged_back` después de acreditado, se responde 200 sin conciliar el saldo. Una devolución parcial que siga aprobada tampoco se descuenta. Reproducir simulando una segunda notificación del mismo pago con esos estados. El estado `refund_pending` de un pago tardío sin cupo es un circuito distinto.

Definir con el dueño cómo imputar devoluciones parciales y contracargos, cuándo reabrir saldo y cuándo liberar fechas. Hasta entonces, conciliar estos casos contra Mercado Pago. Un registro idempotente de ajustes requiere diseño y migración.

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
- **Pruebas adicionales**. Se ejecutaron en memoria los archivos de `supabase/tests` para access, checkout, quote, panel, platform, planes, descuento_reprogramar, ical_detalle y clientes. Para repetir las regresiones automatizadas usar `npm test`. El flujo web se cubre con `playwright test e2e/booking.spec.ts` después del build.
