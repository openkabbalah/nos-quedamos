# Avisos gratuitos, destacados y "Avisame si se libera"

Tres fases, **un PR por fase**, en orden. No mergear: lo revisa y publica Claude.
Leé antes `AGENTS.md`, `docs/producto.md`, `docs/bot.md` y `docs/legales.md`.

## Reglas para las tres fases

- Migraciones nuevas y aditivas, con fecha posterior a la última. No borrar ni reescribir datos. No aplicarlas en producción.
- No cambiar precios, cobros, disponibilidad ni el flujo de reserva existente.
- RLS en toda tabla nueva; sin acceso directo de anon/authenticated. Acceso por funciones `security definer` con `search_path=''`. La service key nunca llega al navegador.
- Textos en español rioplatense, mobile first desde 360 px. Sin dependencias nuevas.
- Cuidar CPU en Cloudflare (ya hubo error 1102): páginas livianas, consultas paginadas.
- Tests: unitarios, SQL en `supabase/tests` y Playwright (ampliar `e2e/database.mjs`). CI en verde.
- Al final de cada PR: resumen, migraciones pendientes, secretos nuevos y cómo apagar la función.

## Fase 1: avisos gratuitos y destacados en /alojamientos

- Tabla propia `free_listings` (no usar `properties` ni `organizations`): nombre, slug, localidad, provincia, coordenadas opcionales, capacidad, precio "desde" por noche (centavos, opcional), horarios de entrada y salida, descripción, servicios (mismos que `lib/directory`), mascotas, hasta 10 fotos, WhatsApp y email del dueño, consentimientos (publicar mi contacto; recibir novedades, separado y opcional, con fecha y versión), estado `borrador|pendiente|publicado|rechazado|baja`.
- Formulario público `/alojamientos/publicar`: corto, con vista previa antes de enviar. Queda `pendiente`. Honeypot, límite por IP y por teléfono, validación de imágenes en el servidor (tipo y tamaño) y compresión en el cliente.
- Enlace privado con token (guardar solo el hash) para que el dueño corrija o dé de baja su aviso. Si edita uno publicado, vuelve a `pendiente`.
- Moderación en `/admin` (solo superadmin): ver, aprobar, rechazar, dar de baja.
- Página del aviso `/alojamientos/aviso/[slug]`, indexable solo si está publicado, con botón "Consultar por WhatsApp" y la aclaración de que la disponibilidad la confirma el dueño.
- En el directorio: primero los clientes del sistema, con etiqueta **Destacado** y el botón actual de reserva; después los avisos gratuitos, con "Consultá al dueño". Con fechas buscadas, un Destacado aparece solo si tiene lugar (como hoy); los gratuitos van en un bloque aparte rotulado "Sin disponibilidad confirmada". Los filtros de zona, personas, precio, mascotas y servicios valen para ambos. La paginación sigue funcionando.
- Contador de consultas por aviso: registrar el clic en "Consultar" sin datos personales del visitante, con protección contra repetidos. Visible en `/admin` y en el enlace privado del dueño, con el texto "Te consultaron N personas este mes" y un botón para probar el sistema.
- Actualizar la política de privacidad y el sitemap.
- Prohibido crear avisos automáticos o copiados de Booking, Airbnb o Google.

## Fase 2: alta por WhatsApp (en el bot actual)

- Apagada por defecto: secreto `WA_AVISOS=1` para activarla. Apagada, el bot se comporta **exactamente** igual que hoy (test que lo pruebe).
- Se activa solo si la persona pide publicar gratis (por ejemplo "quiero publicar"). No interceptar la venta del sistema ni las derivaciones a Fer.
- Pide nombre, ubicación (pin de WhatsApp o texto), capacidad, precio desde, horarios, descripción, fotos y email. Acepta texto desordenado y repregunta lo que falte. Respetar los límites actuales por lead y las bajas.
- Muestra un resumen y el enlace privado de vista previa; solo al responder "publicar" pasa a `pendiente`. Reutiliza las validaciones de la fase 1.
- El consentimiento para novedades se pregunta aparte.
- No mandar mensajes fuera de la ventana de 24 h ni crear plantillas.

## Fase 3: "Avisame si se libera"

- En la página de reservas de un alojamiento, cuando las fechas buscadas no tienen lugar: formulario con nombre y email y consentimiento solo para ese aviso.
- Tabla `availability_watches` con property_id, fechas, personas, vencimiento (el día de llegada) y baja con un clic.
- Un job revisa usando el mismo cálculo de disponibilidad del motor y manda **un solo** email (cola de correo existente) con el enlace para reservar. No bloquea ni reserva la unidad.
- El dueño ve en el panel cuántas personas esperan por fechas, sin sus datos.
- WhatsApp queda para más adelante (requiere plantilla aprobada).
