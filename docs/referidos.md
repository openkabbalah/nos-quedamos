# Referidos y abonos

## Puesta en marcha

1. Aplicá las migraciones hasta `20270103100000_embajadores.sql` antes de desplegar el Worker. Esta actualización reutiliza la función `payments` existente. Verificá el cron de mantenimiento y el webhook de suscripciones.
2. Configurá `NEXT_PUBLIC_APP_URL` y permití la redirección a `/auth/invitacion?next=/embajador` en Supabase Auth. Probá una invitación con un correo controlado. El primer acceso vincula el correo confirmado con el usuario. La vinculación por sí sola no otorga permisos de alojamiento.
3. En `/admin/embajadores`, completá los titulares y CUIT existentes. El control de coincidencias usa los datos disponibles al atribuir. Vinculá el correo oficial de la Secretaría cuando esté confirmado. El código LOSREARTES ya otorga 30 días y 20% de descuento, con comisión cero.
4. Antes de habilitar cobros, probá con cuentas de prueba de Mercado Pago el cambio de importe, la pausa por cobertura total y la reanudación al vencimiento. Contrastá los importes con los recibos. Si falla la sincronización, revisá la tarea de mantenimiento y el estado de la suscripción antes de reintentar. Un pago de importe distinto al previsto requiere conciliación.

## Operación

- El primer enlace válido guarda una cookie HTTP-only por 60 días. Al enviar la solicitud, el código queda asociado al lead por WhatsApp y a la solicitud por correo. Los enlaces posteriores no cambian la atribución. La solicitud de registro queda en la bandeja del superadmin. Usá «Revisar alta» para crear o activar el alojamiento con el mismo email. Para altas asistidas sin solicitud podés ingresar el código manualmente.
- Cada alta recibe un código automático. Personalizalo antes de compartirlo. La comisión general se aplica a códigos nuevos y a los que tenían el porcentaje general anterior. Se conservan los demás porcentajes personalizados y los asientos históricos. La landing y la calculadora leen el porcentaje general. Los convenios institucionales otorgan 30 días gratis y un descuento permanente del 20 %, sin liquidación en efectivo. El descuento y los días quedan fijados al alta. Desactivar el código interrumpe nuevas atribuciones y comisiones.
- Se usa el mes calendario argentino del pago aprobado, con un recibo por alojamiento y mes. El abono parte del precio mensual vigente, incluido el de fundador cuando corresponda. Primero se descuenta el beneficio de alta y luego el crédito del mes anterior. Cada porcentaje se redondea al centavo más próximo, con medios centavos hacia arriba. La comisión se calcula sobre el neto.
- El tope configurable se aplica al abono propio con descuento. El excedente vence. Un mes sin pago no genera comisión. Los recibos históricos sin importe quedan intactos.
- Sin suscripción automática, registrá el pago recibido o la cobertura total desde administración. Con suscripción, el mantenimiento sincroniza el neto con Mercado Pago y registra el recibo de cero al vencimiento si corresponde.
- Liquidá el efectivo por fuera de la aplicación y marcá el pago con una nota. El CSV mensual expresa importes en centavos.

El panel `/embajador` agrupa los importes pendientes y cobrados por mes del abono. En `/panel/referidos` el alojamiento consulta su crédito. En `/admin/embajadores` el superadmin puede desactivar participantes, exportar el período y registrar pagos. La ruta anterior `/admin/referidos` sigue disponible. Los cambios del programa se registran en `private.referral_audit` con fecha, actor y operación.
