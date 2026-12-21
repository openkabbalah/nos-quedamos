# Mercado Pago y comunicaciones

## Configuración por entorno

Usá proyectos separados de desarrollo y producción. Los secretos se configuran en cada servicio y nunca se suben al repositorio.

1. Aplicá las migraciones en Supabase con `supabase db push`. Verificá que estén habilitados Vault, pg_cron y pg_net. Desplegá con `supabase functions deploy payments` desde la raíz. La función pública valida la firma HMAC de Mercado Pago o el encabezado privado `x-internal` según la operación.
2. En Mercado Pago Developers configurá OAuth con PKCE y la URL de redirección HTTPS exacta `<APP_URL>/panel/mp/callback`. Habilitá notificaciones Webhooks de pagos y copiá el secreto de firma del entorno. Cada preferencia indica su URL de notificación con el parámetro `property`. No lo quites al probar el webhook. La URL de regreso del comprador nunca acredita pagos.
3. En Next.js configurá las variables de Supabase existentes, `NEXT_PUBLIC_APP_URL` sin barra final, `MP_CLIENT_ID` y `PAYMENTS_INTERNAL`. Generá este último con `openssl rand -hex 32`.
4. En los secretos de la Edge Function configurá el mismo `PAYMENTS_INTERNAL`, `APP_URL` igual a `NEXT_PUBLIC_APP_URL`, `MP_MODE=sandbox`, `MP_CLIENT_ID`, `MP_CLIENT_SECRET`, `MP_WEBHOOK_SECRET`, `MP_TOKEN_KEY` (generá otra clave con `openssl rand -base64 32`) y los secretos del proveedor de correo que elijas. Supabase aporta `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. El cifrado AES-GCM vincula los tokens a la sede. Si reemplazás la clave, reconectá las cuentas. Para producción usá `MP_MODE=production` y las credenciales correspondientes.
5. Creá dos secretos en Supabase Vault desde el panel. Guardá `https://<proyecto>.supabase.co/functions/v1/payments` como `payments_edge_url` y el valor de `PAYMENTS_INTERNAL` como `payments_internal`. El trabajo `deliver-mail` invoca la función cada minuto cuando hay mensajes pendientes. `booking-reminders` corre a las 12 UTC (9 de Córdoba) para las llegadas en tres días, las de hoy y las salidas de ayer.
6. Con un usuario dueño del alojamiento, abrí **Ajustes → Mercado Pago y plantillas** y conectá la cuenta vendedora de prueba. Los avisos internos van a los correos de los miembros con rol dueño. Al editar plantillas se conserva el texto de los mensajes que ya estaban en cola. WhatsApp registra la apertura del chat, ya que el envío ocurre en el dispositivo.

## Correo transaccional

Aplicá las migraciones antes de desplegar la función `payments`. Configurá sus secretos según el proveedor.

- Brevo es el predeterminado si omitís `EMAIL_PROVIDER` o usás `EMAIL_PROVIDER=brevo`. Configurá `BREVO_API_KEY` y `BREVO_FROM`.
- Solo para `EMAIL_PROVIDER=resend` configurá `RESEND_API_KEY` y `RESEND_FROM`.

El bot y el formulario de bajas usan el mismo selector. Configurá las Edge Functions en Supabase por separado. Para el Worker de Cloudflare, guardá las variables públicas `PLATFORM_CONTACT`, `EMAIL_PROVIDER` y `BREVO_FROM` en la sección `vars` de `wrangler.jsonc`. Los despliegues sobrescriben las variables públicas definidas solo en el panel de Cloudflare. Cargá `BREVO_API_KEY` únicamente como secreto del Worker y mantenela fuera del repositorio. Los destinos internos figuran en [bot](bot.md) y [legales](legales.md).

Usá solo la dirección verificada en el remitente. Otro valor de `EMAIL_PROVIDER` detiene el proceso antes de tomar mensajes. Si cambiás de proveedor, revisá primero los envíos pendientes.

El destinatario puede ver el correo de respuesta (`Reply-To`). Como la sede no tiene un campo de correo propio, se usa el del primer dueño incorporado a esa sede que tenga correo. Si falta, se omite.

## Aceptación en sandbox

- Usá una cuenta compradora de prueba distinta de la vendedora y un correo de prueba que puedas consultar. Reservá en la página pública con una seña positiva. Elegí Mercado Pago en el paso 4 y comprobá que el importe coincida con la seña. Pagá con la tarjeta de prueba y el titular de aprobación indicados por Mercado Pago para Argentina.
- Verificá la respuesta HTTP 200 de la notificación firmada y la reserva confirmada en la ficha. Debe quedar un pago aprobado por ese importe, sin hold y con saldo igual al total menos la seña. Tras el siguiente ciclo de correo, comprobá el mensaje en la casilla y el campo `message_log.provider_id` (`id` de Resend o `messageId` de Brevo). El estado enviado indica que el proveedor aceptó el mensaje.
- Reenviá la notificación desde el proveedor. El pago y la confirmación deben seguir siendo únicos. Para revisar los registros usá el código de la reserva y el slug correctos.

```sql
select b.code, b.status, b.deposit, b.balance, p.mp_payment_id, p.amount, p.status,
       (select count(*) from holds where booking_id=b.id) as holds,
       (select jsonb_agg(jsonb_build_array(event,status,provider_id))
          from message_log where booking_id=b.id) as mensajes
from bookings b join properties a on a.id=b.property_id
left join payments p on p.booking_id=b.id
where a.slug='alma-calma' and b.code='<CODIGO>';
```

Si se acreditó tarde, se intenta recuperar el mismo tipo de unidad, los turnos y el cupón. Si no hay disponibilidad, cambió el método, el importe es incorrecto o hay otro pago aprobado, revisá la operación marcada `refund_pending` y gestioná la devolución manual en Mercado Pago. El aviso al dueño incluye el número de operación.

Si Mercado Pago informa una devolución parcial, total o un contracargo de un pago ya acreditado, se registra en `private.mp_adjustments` y se encola un aviso por dueño una vez por pago y estado. Revisá el número de pago y el código de reserva del correo en Mercado Pago y en el panel. Conciliá el importe acumulado y ajustá la reserva a mano. El sistema mantiene los saldos y las fechas hasta tu intervención. Las devoluciones parciales sucesivas del mismo pago comparten el aviso.

Resend usa el ID del mensaje como clave de idempotencia durante 24 horas. Se evitan reenvíos después de 23 horas desde la creación.

La cola de pagos con Brevo controla los reintentos en la base. Antes de cada reintento se verifica que siga vigente el intento en curso en `message_log` y que no haya fecha de envío ni identificador del proveedor. **Puede haber duplicados** si Brevo aceptó el mensaje pero hubo un timeout, un error de red o un fallo al guardar la respuesta. En ese caso la base puede no reflejar el envío.

Ante errores se reintentan con espera creciente hasta cinco intentos. Revisá los registros `failed` y el historial del proveedor antes de reenviar. Si la cola no avanza, comprobá Vault, `cron.job_run_details` y los estados HTTP en `net._http_response`.

## Pruebas locales

`npm test` ejecuta las migraciones sobre PostgreSQL embebido y el controlador real de la función con transporte HTTP simulado. Cubre el cobro, la firma, el duplicado, las dos variantes de pago tardío, los permisos y los recordatorios. La validación externa requiere las cuentas, el proyecto desplegado y los secretos anteriores.

## Diseño y vista previa de los correos

Ejecutá `node scripts/preview-emails.mjs` con Node 24 desde la raíz. El comando imprime la carpeta temporal donde genera un HTML por evento con datos ficticios. Abrí los archivos en el navegador para revisar el modo oscuro y el ancho móvil. No se conecta a los proveedores ni necesita secretos. Al abrir el HTML, el navegador puede descargar el logo público.

La función `payments` conserva el asunto y envía HTML y texto plano juntos. Editá los mensajes como texto en el panel. La plantilla escapa el contenido, separa oraciones y saltos de línea y presenta los enlaces HTTP y HTTPS como botones. La versión de texto conserva las direcciones.

Aplicá primero la migración `20261214140000_mail_summary.sql`. Al encolar un correo se guarda la ubicación en `message_log.mail_summary`. Para Confirmación y Reserva recibida se incluyen también fechas, horarios, total, saldo y código de esa reserva. La tarjeta refleja los valores del momento de creación del mensaje, incluso en reintentos. Los mensajes anteriores o sin datos suficientes usan el cuerpo original dentro del nuevo diseño sin tarjeta.

## Diagnóstico de errores 503

En los logs de la Edge Function buscá `payments`, la acción y la causa. Por ejemplo, `payments preference Proveedor HTTP 403 /rest/v1/mp_accounts` indica que la consulta de la cuenta recibió un 403. En webhooks o si falla la lectura del pedido, la acción puede quedar como `undefined`. El cliente recibe un 503 sin cuerpo.

Los errores HTTP incluyen el estado y la ruta sin parámetros de consulta ni encabezados. Los errores de red y de lectura de JSON usan mensajes controlados para evitar que se registren tokens, secretos o fragmentos del cuerpo de respuesta. Los errores inesperados se registran como `Error interno`.

Si Mercado Pago rechaza el canje en `/oauth/token`, el log agrega `error`, `message`, `status` y `cause` del JSON, con las credenciales ocultas. Si el cuerpo no es JSON válido, solo se registra el error HTTP con la ruta.

## QR para pagar la seña desde otro dispositivo

Se usa el enlace de Checkout Pro como QR. En el [SDK oficial de Mercado Pago para Node 3.7.0](https://www.npmjs.com/package/mercadopago/v/3.7.0), el cliente `Order` crea una orden en `/v1/orders` y contempla configuración QR con modo dinámico y punto de venta. El cliente `Preference` usa `/checkout/preferences` y devuelve `init_point` y `sandbox_init_point`. Crear otra orden agregaría un segundo circuito de cobro. El QR de esta integración se lee con la cámara del teléfono y abre Checkout Pro. La compatibilidad con el lector interno de la app puede variar.

1. Redesplegá primero la función `payments` y después el sitio. No requiere migraciones ni nuevas credenciales. La RPC `mp_checkout` exige Pro y una cuenta conectada.
2. El huésped elige Mercado Pago, acepta los términos y puede ir directo al pago o tocar **Mostrar QR**. En esta segunda opción, el servidor genera un SVG con `uqr` (sin dependencias adicionales ni servicio externo) a partir de la URL HTTPS de la preferencia. El botón junto al QR abre exactamente esa misma URL. Se conservan la seña, el vencimiento y la referencia. La credencial del vendedor permanece en la función.
3. La computadora consulta `mp_result` con la referencia y el slug. El webhook verificado sigue siendo la única fuente de acreditación. Al vencer el bloqueo se ocultan el QR y el botón. Si el huésped ya pagó, debe esperar el correo de confirmación antes de volver a reservar.

Para validar en sandbox, repetí la prueba de aceptación de este documento desde una computadora. Escaneá con la cámara de un celular, verificá la misma seña y completá el pago con la cuenta compradora de prueba. Dejá abierta la computadora y comprobá que pase de **Esperando pago** a **Reserva confirmada** sin recargar. Repetí con otra reserva sin pagar para comprobar el vencimiento. Evitá registrar URL, QR, tokens o datos de pago en logs o capturas.

## Orders con checkout alojado

La Edge Function `payments` lee `MP_API`. Se mantiene `preferences` por defecto. Solo `orders` cambia las altas de señas y regalos. La acción interna sigue llamándose `preference`. Ante un error no se crea un segundo cobro. Volvé a `preferences` para las altas siguientes y mantené ambos webhooks habilitados.

Referencia consultada: documentación distribuida en el [SDK oficial Node 3.7.0](https://www.npmjs.com/package/mercadopago/v/3.7.0), en `dist/clients/order/create/types.d.ts`, `commonTypes.d.ts` y los métodos create, get y refund. El portal de Developers devolvió HTTP 403 durante la implementación. El SDK describe los campos opcionales, pero queda por verificar en sandbox que la cuenta argentina admita checkout alojado, el TTL corto y el callback por orden. No activar en producción antes de esa verificación.

| Operación     | Preferences                                | Orders                                                                                                                                                                                                       |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Crear         | POST /checkout/preferences                 | POST /v1/orders de tipo online, config.online con callback_url y retornos                                                                                                                                    |
| Botón y QR    | init_point o sandbox_init_point            | checkout_url HTTPS del mismo cobro                                                                                                                                                                           |
| Importe       | unit_price en pesos                        | total_amount y unit_price en pesos decimales como texto. La RPC entrega centavos de la seña sin extras. external_reference también sirve de X-Idempotency-Key                                                |
| Vencimiento   | expiration_date_to                         | expiration_time en segundos ISO 8601 restantes, redondeados hacia abajo al emitir. Puede haber latencia. El vencimiento local sigue rigiendo y el circuito de pagos tardíos se conserva                      |
| Notificación  | ID numérico, GET /v1/payments/{id}         | ID ORD alfanumérico, minúsculas para la firma, GET /v1/orders/{id} con el ID original                                                                                                                        |
| Acreditación  | approved                                   | processed con una transacción acreditada por el total. mp_credit deduplica por ID de pago                                                                                                                    |
| Otros estados | rejected o cancelled                       | failed, rejected o cancelación registran rechazo. Pendiente y expired no acreditan. La reserva vence por su propio reloj                                                                                     |
| Ajustes       | refunded, partially_refunded, charged_back | Estado, refunded_amount o movimientos de refunds y chargebacks de la transacción. mp_adjustment avisa una vez por estado, sin modificar saldos. POST /v1/orders/{id}/refund queda fuera del flujo automático |

### Prueba antes de habilitar Orders

1. En un proyecto aislado desplegá payments con MP_MODE=sandbox y credenciales de prueba. Conectá al vendedor de prueba y habilitá notificaciones firmadas de pagos y órdenes. Dejá una preferencia pendiente.
2. Cambiá MP_API a orders. Pagá la preferencia previa. Generá otra reserva con centavos y extras. Comprobá que el botón y el QR abran el mismo checkout por la seña y que el retorno muestre el estado de la referencia. Verificá que el callback conserve property y data.id, y que user_id corresponda al vendedor. Usá comprador de prueba distinto del vendedor.
3. Simulá aprobación, rechazo, pendiente y vencimiento en operaciones distintas. Reenviá el webhook de aprobación y verificá un pago y una confirmación. Probá reembolso parcial y total desde el proveedor y verificá un aviso por estado sin cambios de saldo.
4. Volvé a preferences con una orden pendiente y completala. Si falta checkout_url o no se reciben los callbacks firmados, mantené preferences e investigá la habilitación con Mercado Pago.
