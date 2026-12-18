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
2. Configurá el contacto público antes del build y en la sección `vars` de `wrangler.jsonc` para que persista en cada despliegue. `PLATFORM_CONTACT` usa `hola@nosquedamos.com.ar` por defecto y `PLATFORM_WHATSAPP` usa `5493534139487` con código de país. Si cambiás las variables, reconstruí las páginas estáticas.
3. Verificá que ningún alojamiento use el slug `eliminar-datos` y aplicá `supabase/migrations/20261222100000_solicitudes_baja.sql`. La migración reserva la ruta y crea la tabla de solicitudes con RLS.
4. El POST usa el backend de Supabase y el correo del Worker de Cloudflare. Configurá `SUPPORT_EMAIL` para recibir las bajas en una casilla privada. Si se omite, se usa el contacto público. Las variables públicas `EMAIL_PROVIDER=brevo` y `BREVO_FROM=hola@nosquedamos.com.ar` también van en `vars`. En Cloudflare cargá `BREVO_API_KEY` únicamente como secreto del Worker. Nunca la incluyas en `wrangler.jsonc`. Solo para `EMAIL_PROVIDER=resend` usá `RESEND_API_KEY` y `RESEND_FROM`. Usá una dirección verificada como remitente. Los secretos de Supabase no se transfieren al Worker. Guardá las claves solo en el servidor.

## Atención de solicitudes

El formulario envía solo el correo a `/eliminar-datos/solicitar`. Se mantiene una solicitud abierta por correo y se admiten hasta 60 altas por hora entre todos los usuarios. El servidor envía a soporte el identificador del pedido. Si falla el proveedor de correo, el pedido queda registrado con `avisada_at` vacío y la página ofrece vías alternativas.

El superadmin puede consultar `solicitudes_baja` con su sesión autenticada. Revisá diariamente las filas con `resuelta_at` vacío, incluidas las que no tienen aviso. Confirmá la identidad y el alcance, coordiná con el alojamiento si corresponde, respondé por el canal verificado y completá `resuelta_at`. Eliminá los registros cuando dejen de ser necesarios. El formulario no borra automáticamente cuentas ni reservas.

El máximo general comunicado es de 30 días. Aplicá los plazos más breves de la [Ley 25.326, artículos 14 y 16](https://www.argentina.gob.ar/normativa/nacional/ley-25326-64790/actualizacion) cuando correspondan, incluidos cinco días hábiles para supresión y diez días corridos para acceso.
