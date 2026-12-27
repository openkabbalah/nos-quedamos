# Avisos gratuitos · Fase 1

Antes de desplegar, aplicar `20270117100000_avisos_gratuitos.sql`. No requiere secretos nuevos. Usa Supabase desde el servidor y el bucket público existente `property-photos` con rutas aleatorias bajo `avisos/`. No hay alta automática ni conexión con el inventario.

- El dueño completa `/alojamientos/publicar`, previsualiza y envía. Debe guardar el enlace privado que aparece al final. No se manda por mail. El fragmento contiene una credencial de acceso que se envía por POST y se compara mediante SHA-256. Nunca copiarla en logs o tickets.
- En `/admin/avisos` revisá la información y las fotos antes de aprobar. Si el aviso cambió, actualizá la página. Las correcciones del dueño siempre requieren revisión. La baja retira el aviso y detiene las novedades. No borra fotos de Storage. Ante pedidos de eliminación, seguir el circuito de privacidad y revisar también los archivos.
- Las autorizaciones se registran por separado con fecha y versión 1. Para retirar novedades, desmarcá la casilla y reenviá el aviso.
- Por hora se admiten 20 envíos por IP de Cloudflare y 6 por WhatsApp normalizado. Fuera de Cloudflare se comparte un cupo de IP. Cada clic en WhatsApp cuenta una vez por navegador, aviso y mes de Córdoba. Otro navegador o el borrado de cookies puede cambiar la estimación.
- Para ocultar los avisos y pausar el alta, la gestión privada y las consultas, configurá `FREE_LISTINGS=0` en el Worker y redesplegá. La moderación sigue disponible. Para volver a activar, quitá esa variable y redesplegá.
