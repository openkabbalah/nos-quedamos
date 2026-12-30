# WhatsApp de Nos Quedamos

## Preparar un entorno de prueba

1. Usá un proyecto de Supabase de desarrollo separado y el número de prueba de Meta. En WhatsApp → Configuración de la API agregá un destinatario propio y verificá su código. No registres el número comercial durante esta prueba.
2. Aplicá Leads y después, en orden, `20261221100000_whatsapp_bot.sql`, `20261225100000_bot_conversacional.sql` y `20261226100000_bot_derivar_fer.sql`. Verificá el bucket existente `property-photos`, Auth con SMTP y la URL de redirección `<APP_URL>/auth/invitacion`. El panel y la función deben apuntar al mismo proyecto.
3. Configurá los secretos en **Supabase → Edge Functions → Secrets**. No los pegues en el código, en el historial del shell ni en tickets. No se necesitan variables públicas nuevas en Cloudflare.
4. Desplegá el panel y ejecutá `supabase functions deploy whatsapp-bot` en el proyecto de prueba. El bloque en `supabase/config.toml` desactiva JWT solo para el webhook, que valida la firma del cuerpo original. Zod se resuelve con el mapa de importaciones de la función para validar la salida de Anthropic también en Deno.
5. Para recuperar trabajos interrumpidos, habilitá pg_cron y pg_net y guardá en Vault **solo la URL pública** de la función con nombre `whatsapp_bot_url`. Verificá el trabajo `wa-reanudar` en cron.job. Usa un ticket interno de un uso válido 55 segundos. Si pg_cron no existía al migrar, ejecutá el bloque de programación de la migración después de habilitarlo.

| Variable                                | Uso                                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| WHATSAPP_VERIFY_TOKEN                   | Valor privado elegido por Fer para la verificación GET                                                  |
| META_APP_SECRET                         | Secreto de la aplicación Meta para el HMAC SHA-256                                                      |
| PHONE_NUMBER_ID                         | Identificador del número emisor de Meta en ese entorno, no el teléfono ni la WABA                       |
| WHATSAPP_TOKEN                          | Token de Graph con acceso al número y permiso whatsapp_business_messaging                               |
| ANTHROPIC_API_KEY                       | Acceso a Messages                                                                                       |
| ANTHROPIC_MODEL                         | Cualquier modelo de Anthropic con soporte para tool use                                                 |
| ANTHROPIC_MODEL_CHARLA                  | Opcional. Modelo que redacta las respuestas; por defecto claude-sonnet-5-6                              |
| APP_URL                                 | URL HTTPS de la aplicación sin barra final                                                              |
| FER_WHATSAPP                            | Secreto opcional de la función. Número internacional de Fer con 10 a 15 dígitos, sin signo ni espacios. |
| FER_EMAIL                               | Casilla privada de derivaciones, independiente de PLATFORM_CONTACT y SUPPORT_EMAIL                      |
| EMAIL_PROVIDER                          | brevo por defecto o resend                                                                              |
| BREVO_API_KEY, BREVO_FROM               | Clave y dirección verificada para Brevo                                                                 |
| RESEND_API_KEY, RESEND_FROM             | Solo si elegís Resend, clave y dirección verificada                                                     |
| SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | Variables que provee Supabase al runtime. Nunca pasarlas al navegador                                   |

## Webhook de Meta

En la app de Meta seleccioná WhatsApp → Configuración → Webhooks. Indicá `https://<proyecto>.supabase.co/functions/v1/whatsapp-bot` y el mismo token de verificación. Suscribí la app a la cuenta de WhatsApp Business y al campo `messages`. Para coexistencia suscribí también `smb_message_echoes`, `history` y `smb_app_state_sync`. Graph usa v25.0. El webhook descarta eventos de otros PHONE_NUMBER_ID y estados de entrega. Confirma el lote tras guardarlo en PostgreSQL. La IA, las fotos, el correo y los envíos corren en segundo plano.

En producción usá **Embedded Signup → conectar app existente** con el número comercial de Fer. No migres ni desregistres la app. Autorizá la sincronización y configurá el ID y token de producción únicamente en su proyecto. Los mensajes del historial y los ecos se registran como Fer sin responder. La sincronización que trae únicamente contactos no crea mensajes ni importa la agenda. Un contacto nuevo que escribe en vivo arranca con el bot activo, sin necesidad de reactivarlo; los chats importados del historial quedan apagados. Un eco en vivo pausa el bot 12 horas. Fer puede reactivarlo antes en Administración → Leads. Las pausas manuales y las derivaciones no caducan. Revisá los saludos y ausencias en la app para evitar respuestas duplicadas. La API no administra sus etiquetas ni respuestas rápidas.

## Conversación y límites

- El modelo recibe el perfil, los campos pendientes y hasta ocho mensajes anteriores de ese lead en orden cronológico. Las consultas de venta se responden con `conocimiento.ts` sin avanzar el registro. Revisá esa base al cambiar precios o condiciones.
- Pedí juntos cantidad y capacidad de todos los tipos. El resumen incluye zona, unidades, tarifa nocturna, correo y cantidad de fotos. La única confirmación autoriza crear la cuenta y el borrador y explica los enlaces públicos. La versión 3 de consentimiento referencia la respuesta original y el turno del resumen. Si se corrige un dato hay que revisar el resumen actualizado.
- Para crear el borrador hacen falta también el correo y los tipos de unidad con nombre, cantidad, capacidad y tarifa por noche. Se suman las cantidades (hasta 100). Canales y calendario son opcionales. Si faltan horarios se sugieren 14:00 y 10:00. Los datos pendientes quedan registrados en el evento de alta y los servicios y políticas faltantes figuran como “A completar en el panel”.
- Se admiten hasta 10 imágenes JPEG, PNG o WebP de 5 MiB cada una. Se guardan referencias temporales hasta recibir **LISTO** y la confirmación del resumen. Después se descargan desde Meta y se suben al bucket público con rutas aleatorias. Quien tenga la URL de una foto podrá verla incluso antes de publicar el alojamiento.
- La creación del borrador, tipos, unidades, invitación del equipo y prueba activa se hace en una transacción. La invitación de Auth se envía después. Si falla, Fer debe revisar la ficha y la invitación antes de reintentar el acceso. El dueño acepta su correo, revisa Ajustes y publica explícitamente en `/panel/publicar`.
- Se deriva por pedido de persona, reclamo, insulto, facturación, consulta sin respaldo, dos fallos consecutivos de comprensión o error de integración. El correo contiene el enlace a Leads. El evento queda en la ficha aunque falle el correo. Una baja bloquea al bot incluso al reactivarlo y marca perdido por opt-out.
- Más de 12 mensajes entrantes por minuto por lead o alcanzar 30 respuestas diarias (Córdoba) interrumpe la automatización. El reloj compartido separa los intentos por al menos 51 ms. Graph reintenta 429 y errores 5xx con esperas de 1, 2 y 4 segundos. Ante un envío incierto se deriva para evitar duplicarlo.

## Plantillas

Pedí aprobación en WhatsApp Manager, idioma español de Argentina (`es_AR`), para `seguimiento_prueba`, `prueba_por_vencer` y `bienvenida`. Meta define la categoría según el texto. Usá solo plantillas aprobadas y con consentimiento de contacto. Desde las 24 horas del último mensaje entrante el bot no manda texto libre. Los nombres permitidos y el formato están en `templates.ts`.

## Verificación

- Ejecutá `npx vitest run lib/whatsapp-bot.test.ts` y la suite SQL de CI con `supabase/tests/whatsapp_bot.sql`. Para el runtime, desde la carpeta de la función corré `deno check --no-lock index.ts`.
- Desde el destinatario habilitado escribí al número de prueba. Verificá saludo, correo controlado, unidades, fotos y confirmación única. Antes de publicar comprobá que la URL pública no muestre el borrador. Revisá la invitación y publicá únicamente en desarrollo.
- En conversaciones independientes probá una derivación y una baja. Repetí un evento con el mismo wamid y verificá que aparezca una sola vez. El número de prueba no reproduce toda la coexistencia. Al habilitarla, verificá el eco y la pausa con una conversación controlada antes de activar anuncios. No copies cuerpos, firmas, URLs de verificación ni teléfonos a logs.

El aviso a Fer usa el ID del mensaje que originó la derivación como clave estable. Hace hasta tres intentos de 12 segundos cada uno, con esperas de uno y dos segundos. Si fallan, la derivación queda registrada en Leads.

## Clasificación y diagnóstico

El bot usa `tool_choice: { type: "auto" }` con cualquier modelo que admita herramientas, incluso si rechaza la selección forzada. El mensaje de sistema pide llamar a `clasificar`. Si falta esa llamada o los datos no pasan la validación, el bot deriva la conversación a Fer.

Los errores HTTP de Anthropic y Meta incluyen el estado y un extracto saneado de hasta 300 caracteres. Se conservan categorías, códigos y motivos técnicos conocidos. Se omite el texto libre porque puede incluir credenciales o datos del lead.

## Contacto directo de Fer

Al pedir una persona, el bot deriva sin consultar al modelo. Si hay permiso y la ventana de 24 horas sigue abierta, cada derivación ofrece el contacto de Fer. El dueño configura `FER_WHATSAPP` en Supabase. La derivación y el aviso posterior muestran el teléfono como texto, sin enlace. Para celulares argentinos del área 353 se usa el formato `+54 9 353 XXX-XXXX`. En los demás casos se antepone `+` a los dígitos. Si la variable falta o es inválida, se omite el teléfono. El número se agrega solo al enviar a WhatsApp y queda fuera del historial del modelo.

El bot queda pausado. Durante las 12 horas siguientes puede enviar un solo recordatorio ante otro mensaje del lead. La reserva del aviso se hace bajo bloqueo en `wa_accion` antes de contactar a Meta para evitar duplicados incluso ante una entrega incierta. Una baja, la intervención de Fer o reactivar el bot cancelan el aviso pendiente. No se inicia otra derivación ni se manda otro correo por el recordatorio.

## Lotes, demo y seguimiento inicial

Aplicá primero `20261228100000_bot_mejoras_leads.sql` y luego `20261229100000_bot_horario_recontacto.sql`. Después desplegá `whatsapp-bot`. Verificá pg_cron, pg_net, el secreto de Vault `whatsapp_bot_url` y el job existente `wa-reanudar`. La migración actualiza funciones y el job sin reescribir conversaciones.

El webhook acusa recibo enseguida. Tras ocho segundos de silencio, `wa_lote` agrupa los mensajes pendientes del mismo lead, conserva los originales y entrega un solo turno. Alma Calma se muestra únicamente como demo.

El cron corre cada minuto. El recordatorio único apunta a 2 h 30 min desde el último mensaje del lead. Se envía de lunes a sábado entre las 08:00 inclusive y las 21:00 exclusive en Córdoba, excepto feriados nacionales. Si el momento ideal queda afuera, se usa la próxima apertura dentro de las 24 h. Si la ventana vence antes, se adelanta al último minuto hábil, respetando 30 minutos de espera. Si no hay horario posible, Fer ve **sin recontacto posible** en la línea de tiempo. Este recordatorio de leads nuevos sigue siendo de texto libre.

## Seguimiento de pruebas

Aplicá `20270101100000_bot_plantillas.sql` y redesplegá `whatsapp-bot`. Fer gestiona la activación con `WA_PLANTILLAS=1`. El cron usa el horario hábil anterior y exige al menos un mensaje entrante. Envía `prueba_por_vencer` únicamente el día en que faltan tres días, incluso si la ventana sigue abierta. Si ese día es inhábil se omite el aviso. No se programa `bienvenida`.

Hay un solo intento por lead y plantilla. Si Graph rechaza el envío o no lo confirma, se registra `plantilla_fallida`, se pausa el bot y se marca el seguimiento manual para hoy. Revisá en Meta antes de contactar al lead, ya que un timeout no confirma el rechazo.

La función privada `wa_habil` calcula los feriados nacionales fijos, trasladables, Carnaval y Viernes Santo según la Ley 27.399. Revisá cada año los traslados excepcionales por decreto en el calendario oficial y actualizá esa función cuando corresponda. Los días no laborables turísticos y los feriados configurados por un alojamiento no forman parte del calendario nacional del bot.

Revisá en `lead_eventos` el estado `recordatorio_reservado`, `recordatorio_enviado` o `recordatorio_fallido`. Ante una entrega incierta se evita reintentar para prevenir duplicados.

## Onboarding y avisos internos

Aplicá primero `20270105100000_bot_onboarding.sql` y después redesplegá `whatsapp-bot`. El cron existente busca borradores completados y conversaciones en las que el bot lleva más de una hora esperando respuesta. El alta genera un aviso en el próximo ciclo. Para esperas rige el horario hábil del bot en Córdoba. Se manda un correo a FER_EMAIL por período de silencio, con hasta tres intentos y una clave estable. El evento aviso_fer identifica el intento, no garantiza entrega.

Con la adenda 31b, después de más de 24 horas desde ambos mensajes, en horario hábil y con `WA_PLANTILLAS=1`, se admite un solo intento de recontacto por lead entre ambas plantillas. La baja, la pausa, la derivación y los recordatorios iniciales previos lo impiden.

- `alta_incompleta` corresponde a nombre, localidad, tipos, fotos o confirmar sin alojamiento vinculado. Marketing, es_AR, en revisión. Mantené desactivado el envío hasta su aprobación.
- `seguimiento_prueba` requiere un prospecto sin paso de alta, sin prueba iniciada y con un evento `motor_visto` en `lead_eventos`. Enviar el enlace por sí solo no acredita la visita.

Al responder se retoma el paso guardado. Una respuesta afirmativa a la plantilla nunca autoriza el alta.

Para la revisión semanal buscá en lead_eventos el tipo pregunta_sin_respuesta. detalle.mensaje apunta al último mensaje del turno en lead_mensajes. Revisá también los mensajes consecutivos de esa conversación. No se copian los textos al log.

## Parámetros de las plantillas de Marketing (es_AR)

Antes del merge aplicá `20270106100000_plantillas_parametros.sql` y `20270107100000_bot_alta_incompleta.sql`. Después redesplegá `whatsapp-bot`. La migración no activa envíos. El orden del cuerpo se define en la constante `orden` de `templates.ts`.

| Plantilla          | {{1}}                      | {{2}}                                               |
| ------------------ | -------------------------- | --------------------------------------------------- |
| alta_incompleta    | Primer nombre del contacto | —                                                   |
| seguimiento_prueba | Primer nombre del contacto | Nombre del alojamiento                              |
| prueba_por_vencer  | Primer nombre del contacto | Fin de prueba en Córdoba, por ejemplo «15 de enero» |

Si falta el contacto se usa «buenas». Cada variable ocupa una sola línea de hasta 60 caracteres. Si la plantilla requiere un segundo dato y falta se registra `plantilla_no_corresponde` sin consumir el intento ni pausar el bot. Al completar el dato se vuelve a evaluar el horario y la elegibilidad. Las fallas anteriores de Graph siguen en revisión manual.

## Demo y avisos de atención a Fer

Aplicá `20270108100000_aviso_fer.sql` antes de desplegar `whatsapp-bot`. El saludo y los recordatorios usan la demo de Alma Calma como ejemplo de interfaz. El permiso único sigue en el resumen previo al alta.

Las derivaciones y esperas de más de una hora mantienen el correo y suman un aviso independiente a FER_WHATSAPP. Para abrir la ventana, Fer debe escribir desde ese número al del bot después del deploy. Solo se registra la hora y una huella del destino en el reloj privado. Los ecos, el historial del chat interno y el contenido del aviso quedan fuera del modelo. El evento aviso_fer_whatsapp reserva un intento por origen, no certifica entrega. Hay hasta tres intentos ante 429 o 5xx. Ante respuesta incierta de red no se repite.

Fuera de las 24 horas, pedí en WhatsApp Manager la aprobación de `aviso_lead_fer` (Utilidad, es_AR). Cuerpo con cinco variables posicionales:

```text
Alojamiento: {{1}}
{{2}}
{{3}}
{{4}}
{{5}}
Fin del aviso.
```

Ejemplos ficticios en orden: “Posada Sol, Córdoba”, “Consulta: ¿Cómo sincronizo?”, “Paso: unidades”, “Necesita atención personal”, “+5493510000000”. Solo después de la aprobación Fer puede configurar WA_AVISO_FER_APROBADA=1. También debe estar activa WA_PLANTILLAS=1. Sin ambos permisos queda el mail fuera de ventana.

## Avisos gratuitos por WhatsApp · Fase 2

La opción queda apagada si falta `WA_AVISOS` o su valor es distinto de `1`. Aplicá primero `20270118100000_avisos_whatsapp.sql`, publicá la web con la vista previa privada y redesplegá `whatsapp-bot` con los módulos compartidos. Verificá `APP_URL` y el correo de moderación. Para habilitar, configurá el secreto `WA_AVISOS=1` en Supabase. Para apagar, quitá el secreto o usá `0`. No hay plantillas nuevas ni tareas programadas de avisos.

Probá con el número de prueba. Pedí «quiero publicar gratis». Podés enviar datos en cualquier orden y ubicación por pin o texto. La localidad y provincia se necesitan para los filtros del directorio. Mandá hasta diez fotos propias y escribí LISTO. Respondé NOVEDADES o SEGUIR a la pregunta opcional. Un «no» aislado en esa pregunta rechaza las novedades. Las bajas generales se siguen respetando.

El resumen da un enlace privado con una credencial en el fragmento. El historial del bot registra una etiqueta sin la credencial. Al corregir el resumen se reemplaza el enlace. Solo PUBLICAR en un turno posterior envía el aviso a moderación. Desde entonces, el último enlace sirve para editar o dar de baja. Los límites de envío, las pausas humanas y la ventana de 24 horas se mantienen.

## Despliegue manual desde GitHub

Guardá `SUPABASE_ACCESS_TOKEN` como secreto de Actions y en **Actions → Desplegar whatsapp-bot → Run workflow** elegí `main`. El flujo verifica el bot con Deno y despliega solo `whatsapp-bot` desde la raíz, con sus módulos de `_shared` y `verify_jwt = false` según `supabase/config.toml`. El webhook valida el token del GET y la firma de Meta del POST. Para volver atrás, revertí por PR los cambios del bot y de sus módulos compartidos a la última versión estable y, una vez integrado en `main`, ejecutá el flujo de nuevo.
