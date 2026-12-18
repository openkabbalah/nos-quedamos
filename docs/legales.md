# Páginas legales de Nos Quedamos

## URLs para Meta

| Campo de la app de WhatsApp     | URL final                                 |
| ------------------------------- | ----------------------------------------- |
| Política de privacidad          | https://nosquedamos.com.ar/privacidad     |
| Términos del servicio           | https://nosquedamos.com.ar/terminos       |
| Eliminación de datos de usuario | https://nosquedamos.com.ar/eliminar-datos |

En la configuración básica de la app, elegí la opción de **URL de instrucciones de eliminación de datos**. Es una página para personas, no un callback de Meta. Después del despliegue, abrí las tres URLs en una ventana privada y verificá el contacto antes de enviarlas a revisión. Las tres son estáticas, indexables y funcionan sin JavaScript.

## Antes del despliegue

1. Revisá los textos, los plazos y los canales de soporte con el responsable. Al cambiar el contenido, actualizá la fecha en `app/(public)/legal.tsx`.
2. Configurá `PLATFORM_CONTACT` o, si falta, `NEXT_PUBLIC_CONTACTO_EMAIL` antes del build y en el Worker. En ausencia de ambas se usa el mismo correo de respaldo de la landing. Confirmá `PLATFORM_WHATSAPP` con código de país. El valor de respaldo es el de la plataforma en wrangler.jsonc.
3. Verificá que ningún alojamiento use el slug `eliminar-datos` y aplicá `supabase/migrations/20261222100000_solicitudes_baja.sql`. La migración reserva la ruta y crea la tabla de solicitudes con RLS.
4. El POST necesita el backend de Supabase existente y `RESEND_API_KEY` y `RESEND_FROM` configurados en el servidor de Cloudflare, con un remitente verificado. Los secretos de las Edge Functions no se transfieren al Worker. No expongas las claves al navegador.

## Atención de solicitudes

El formulario envía solo el correo a `/eliminar-datos/solicitar`. Se mantiene una solicitud abierta por correo y se admiten hasta 60 altas por hora entre todos los usuarios. El servidor envía a soporte el identificador del pedido. Si falla Resend, el pedido queda registrado con `avisada_at` vacío y la página ofrece vías alternativas.

El superadmin puede consultar `solicitudes_baja` con su sesión autenticada. Revisá diariamente las filas con `resuelta_at` vacío, incluidas las que no tienen aviso. Confirmá la identidad y el alcance, coordiná con el alojamiento si corresponde, respondé por el canal verificado y completá `resuelta_at`. Eliminá los registros cuando dejen de ser necesarios. El formulario no borra automáticamente cuentas ni reservas.

El máximo general comunicado es de 30 días. Aplicá los plazos más breves de la [Ley 25.326, artículos 14 y 16](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion) cuando correspondan, incluidos cinco días hábiles para supresión y diez días corridos para acceso.
