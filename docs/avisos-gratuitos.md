# Avisos gratuitos · Fase 1

Antes de desplegar, aplicar `20270117100000_avisos_gratuitos.sql`. No requiere secretos nuevos. Usa Supabase desde el servidor y el bucket público existente `property-photos` con rutas aleatorias bajo `avisos/`. No hay alta automática ni conexión con el inventario.

- El dueño completa `/alojamientos/publicar`, previsualiza y envía. Debe guardar el enlace privado que aparece al final. No se manda por mail. El fragmento contiene una credencial de acceso que se envía por POST y se compara mediante SHA-256. Nunca copiarla en logs o tickets.
- En `/admin/avisos` revisá la información y las fotos antes de aprobar. Si el aviso cambió, actualizá la página. Las correcciones del dueño siempre requieren revisión. La baja retira el aviso y detiene las novedades. No borra fotos de Storage. Ante pedidos de eliminación, seguir el circuito de privacidad y revisar también los archivos.
- Las autorizaciones se registran por separado con fecha y versión 1. Para retirar novedades, desmarcá la casilla y reenviá el aviso.
- Por hora se admiten 20 envíos por IP de Cloudflare y 6 por WhatsApp normalizado. Fuera de Cloudflare se comparte un cupo de IP. Cada clic en WhatsApp cuenta una vez por navegador, aviso y mes de Córdoba. Otro navegador o el borrado de cookies puede cambiar la estimación.
- Para ocultar los avisos y pausar el alta, la gestión privada y las consultas, configurá `FREE_LISTINGS=0` en el Worker y redesplegá. La moderación sigue disponible. Para volver a activar, quitá esa variable y redesplegá.

## Fase 2 · Ubicación y avisos de moderación

El formulario permite pegar un enlace HTTPS de Google Maps o completar el campo con la ubicación del dispositivo, previa autorización. Los enlaces cortos se muestran sin descargarlos ni seguir sus redirecciones. Las coordenadas de los avisos anteriores siguen funcionando.

Configurá `FER_EMAIL` como secreto tanto en el Worker de Cloudflare (formulario y correcciones) como en Supabase (alta por WhatsApp). Los dos usan el envío transaccional existente con `EMAIL_PROVIDER` y sus credenciales en cada entorno. Por cada envío a revisión se intenta un correo a Fer con el enlace de moderación, sin datos del dueño. Si falla, el aviso sigue pendiente y se registra una advertencia sin datos privados. No hay reintento automático de correo.

Para apagar también el alta por WhatsApp, quitá `WA_AVISOS` en Supabase. El interruptor del Worker es independiente. Consultá [la configuración del bot](bot.md).

## Fase 3 · Avisame si se libera

Aplicar primero `20270119100000_avisos_disponibilidad.sql`. Requiere pg_cron y la cola de correo que ya procesa payments. No agrega secretos ni requiere redesplegar funciones.

Con la lista de espera habilitada en el alojamiento, buscá fechas ocupadas desde «¿Tus fechas están en gris?» y elegí el grupo. Si no hay lugar, completá nombre y correo y aceptá el aviso único. Guardá el enlace privado que aparece al confirmar para cancelar con un clic. Solo se conserva su hash. El aviso vence al empezar el día de llegada en Córdoba.

El trabajo `availability-watches` revisa hasta 50 solicitudes por minuto y vuelve a evaluar cada una a partir de los cinco minutos. La cola comprueba de nuevo la disponibilidad antes de entregar. Si se ocupó, espera otra oportunidad. Se permite un solo intento de envío para evitar duplicados incluso si el proveedor no confirma la entrega. El enlace recupera fechas y grupo, sin asegurar ni bloquear lugar.

En Inicio, solo el dueño ve el número de correos distintos por fechas. El historial del alojamiento no guarda el destinatario del aviso.

Para pausar altas globalmente, configurar `AVAILABILITY_WATCHES=0` en el Worker. Para frenar también el encolado, desactivar el trabajo con `select cron.alter_job(jobid, active := false) from cron.job where jobname='availability-watches';` (usar true para reanudar). Los avisos ya en cola siguen sujetos a las comprobaciones de entrega. Desactivar la lista de espera del alojamiento impide también su entrega mientras esté apagada. La baja sigue disponible.
