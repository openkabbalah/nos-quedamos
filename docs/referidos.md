# Referidos y abonos

## Puesta en marcha

1. Aplicá `20261218100000_referidos.sql`, actualizá la función de Supabase `payments` y desplegá el Worker en la misma ventana de mantenimiento. Verificá el cron de mantenimiento y el webhook de suscripciones.
2. Configurá `NEXT_PUBLIC_APP_URL` y permití la redirección a `/auth/invitacion?next=/embajador` en Supabase Auth. Probá una invitación con un correo controlado. El primer acceso vincula el correo confirmado con el usuario. La vinculación por sí sola no otorga permisos de alojamiento.
3. En `/admin/referidos`, completá los titulares y CUIT existentes. El control de coincidencias usa los datos disponibles al atribuir. Vinculá el correo oficial de la Secretaría cuando esté confirmado. El código LOSREARTES ya otorga 30 días y 20% de descuento, con comisión cero.
4. Antes de habilitar cobros, probá con cuentas de prueba de Mercado Pago el cambio de importe, la pausa por cobertura total y la reanudación al vencimiento. Contrastá los importes con los recibos. Si falla la sincronización, revisá la tarea de mantenimiento y el estado de la suscripción antes de reintentar. Un pago de importe distinto al previsto requiere conciliación.

## Operación

- El enlace guarda el código por 60 días. La solicitud de registro queda en la bandeja del superadmin. Usá «Revisar alta» para crear o activar el alojamiento con el mismo email. Para altas asistidas sin solicitud podés ingresar el código manualmente.
- La comisión general se usa para códigos nuevos. Cada código tiene su propia comisión, descuento y prueba. El descuento y los días quedan fijados al alta. Reasignar cambia el beneficiario futuro y conserva los asientos anteriores. Desactivar el código interrumpe nuevas atribuciones y comisiones.
- Se usa el mes calendario argentino del pago aprobado, con un recibo por alojamiento y mes. El abono parte del precio mensual vigente, incluido el de fundador cuando corresponda. Primero se descuenta el beneficio de alta y luego el crédito del mes anterior. Cada porcentaje se redondea al centavo más próximo, con medios centavos hacia arriba. La comisión se calcula sobre el neto.
- El tope configurable se aplica al abono propio con descuento. El excedente vence. Un mes sin pago no genera comisión. Los recibos históricos sin importe quedan intactos.
- Sin suscripción automática, registrá el pago recibido o la cobertura total desde administración. Con suscripción, el mantenimiento sincroniza el neto con Mercado Pago y registra el recibo de cero al vencimiento si corresponde.
- Liquidá el efectivo por fuera de la aplicación y marcá el pago con una nota. El CSV mensual expresa importes en centavos.
