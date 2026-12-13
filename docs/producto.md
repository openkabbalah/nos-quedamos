# Sistema de reservas multialojamiento

Documento de producto, arquitectura y prompts para Codex · Dec 12, 2026 · @Revolución Virtual

## Resumen y alcance

Construimos un sistema de reservas directas multialojamiento, con la misma estructura y recorrido que BAMO (soybamo.com) para que un alojamiento que ya lo usa se sienta en casa desde el primer día, más 11 funcionalidades que BAMO no tiene. El primer cliente es Alma Calma (Roly, Agua de Oro, Córdoba); después se revende a otros complejos con un fijo mensual en pesos y sin comisiones.

**Qué entra**

- **Paridad con BAMO:** página pública de reservas por alojamiento, reserva en 4 pasos, cobro de seña por transferencia, Mercado Pago o WhatsApp, panel con calendario por unidad, ficha de reserva, reservas, clientes, métricas, cupones, promociones, mails automáticos y usuarios del equipo.
- **Extras propios:** experiencias reservables, plantillas de WhatsApp, check-in online, estado de limpieza de cada unidad, feriados y fines de semana largos automáticos, lista de espera, reseñas y cupón de regreso, cotizador de grupos, vouchers de regalo, resumen semanal e integración con la web propia del alojamiento.
- **Plataforma:** alta de alojamientos, planes y cobro del abono, panel de superadministrador para Fer.

**Qué queda para después**

- Sincronización con Booking y Airbnb por iCal y el channel manager en tiempo real. El modelo de datos ya los contempla (canal de origen y bloqueos externos) para sumarlos sin rehacer nada.

**Principios de producto**

- Se usa desde el celular sin capacitación: todo el panel funciona en pantallas de 360 px.
- El huésped reserva solo en menos de 1 minuto; el dueño solo aprueba y cobra.
- Misma estructura que BAMO (menú, calendario, ficha, pasos), con identidad visual, nombre y código propios.

## Arquitectura y stack

La aplicación (página pública, panel y superadmin) se publica en Cloudflare desde GitHub en cada cambio, y toda la lógica sensible vive en Supabase: datos con RLS, usuarios, fotos, funciones para webhooks y tareas programadas.

&#91;embedded content: arquitectura · Cloudflare + Supabase\]

El huésped y el equipo solo hablan con Cloudflare; Mercado Pago confirma pagos contra una Edge Function y pg\_cron dispara mails, vencimientos de holds y recordatorios.

| Pieza | Servicio | Uso |
| --- | --- | --- |
| Front y servidor web | Next.js en Cloudflare (adaptador OpenNext), conectado a GitHub | Página pública, panel, superadmin, SEO |
| Base de datos | Supabase Postgres | Datos con RLS, restricción anti-solapamiento, funciones de precio |
| Usuarios | Supabase Auth | Login de equipos, invitaciones por rol |
| Archivos | Supabase Storage | Fotos, comprobantes, vouchers PDF |
| Lógica de servidor | Supabase Edge Functions | Webhook de Mercado Pago, mails, check-in |
| Tareas programadas | pg\_cron | Vencer holds cada minuto, recordatorios, resumen semanal |
| Tiempo real | Supabase Realtime | Calendario actualizado en todos los dispositivos |
| Pagos | Mercado Pago (OAuth por alojamiento) | Señas, vouchers, abono mensual |
| Mails | Resend | Mails transaccionales |
| Errores | Sentry | Monitoreo |

**Entornos:** desarrollo (proyecto Supabase dev + previews de Cloudflare por rama) y producción (Supabase prod + rama `main`). Dominio del producto con subdominio `app.` para el panel y rutas `/<slug>` para cada alojamiento.

## Modelo de datos y multialojamiento

Cada fila de negocio lleva `property_id` y la seguridad a nivel de fila (RLS) de Supabase impide que un alojamiento vea datos de otro. Los montos se guardan en centavos de peso (enteros) y las fechas de estadía como `date` (noches = `check_out - check_in`), en zona horaria `America/Argentina/Cordoba`.

**Tablas principales**

| Tabla | Para qué | Campos clave |
| --- | --- | --- |
| `organizations` | Cliente que paga el abono (puede tener varios alojamientos) | plan, estado de suscripción, vencimiento |
| `properties` | Alojamiento con su página pública | slug (`/alma-calma`), nombre, ubicación, descripción, check-in/out, late checkout, desayuno, mascotas, políticas, datos bancarios, % de seña, minutos de bloqueo, WhatsApp |
| `members` | Usuarios del equipo por alojamiento | user\_id, property\_id, rol |
| `unit_types` | Tipo de unidad ("Bungalow Superior") | capacidad, camas, fotos, descripción, servicios |
| `units` | Unidad física ("B1", "B4") | unit\_type\_id, nombre corto, orden, estado de limpieza |
| `rate_plans` / `rates` | Precio por noche por tipo y fecha | fecha, precio, estadía mínima, cerrado a llegada/salida |
| `seasons` | Temporadas y reglas por rango | desde, hasta, precio base, estadía mínima |
| `promotions` | Descuentos automáticos | tipo (estadía larga, anticipación, días), % o monto, condiciones |
| `coupons` | Códigos de descuento | código, % o monto, vigencia, usos máx., usos |
| `extras` | Servicios adicionales y experiencias | tipo (por estadía, por noche, por persona, con horario), precio, cupo |
| `extra_slots` | Turnos de experiencias con cupo | extra\_id, fecha y hora, cupo, ocupados |
| `guests` | Ficha del huésped por alojamiento | nombre, email, WhatsApp, DNI, notas, cantidad de estadías |
| `bookings` | Reserva | código, estado, canal, fechas, adultos, niños, bebés, mascotas, totales, seña, saldo, cupón, origen |
| `booking_units` | Unidades asignadas a una reserva | booking\_id, unit\_id, precio por noche congelado |
| `booking_extras` | Extras de la reserva | extra\_id, slot\_id, cantidad, precio congelado |
| `payments` | Cobros de seña y saldo | método, monto, estado, comprobante, id de Mercado Pago |
| `holds` | Bloqueo temporal mientras el huésped paga | unidades, fechas, vence\_a |
| `blocks` | Bloqueos manuales o externos (iCal futuro) | unit\_id, fechas, motivo, origen |
| `message_templates` / `message_log` | Mails y WhatsApp | evento, canal, texto con variables, enviado\_a |
| `checkins` | Check-in online | DNI, patente, hora de llegada, acepta normas, firma |
| `waitlist` | Lista de espera | fechas, huéspedes, contacto, avisado |
| `vouchers` | Vouchers de regalo | código, monto, comprador, destinatario, saldo |
| `group_quotes` | Cotizaciones de grupos | unidades, espacios, comidas, total, estado |
| `holidays` | Feriados de Argentina | fecha, nombre, fin de semana largo |
| `audit_log` | Quién cambió qué | actor, acción, entidad, antes, después |

**Roles**

| Rol | Puede |
| --- | --- |
| Superadmin (Fer) | Todo, en todos los alojamientos; altas, planes, soporte |
| Dueño | Todo en su alojamiento, incluidas tarifas, pagos, usuarios y ajustes |
| Recepción | Reservas, calendario, clientes, check-in y mensajes; no ve métricas de ingresos ni ajustes |
| Limpieza | Solo el tablero de estado de unidades y llegadas/salidas del día |

**Reglas que protegen la disponibilidad**

- Una restricción de exclusión en Postgres (`daterange` + `unit_id`) impide dos reservas, bloqueos u holds solapados en la misma unidad, aunque lleguen dos pedidos al mismo segundo.
- La disponibilidad y el precio se calculan siempre en el servidor (función `quote()`); el navegador nunca envía precios.
- Los precios por noche, extras y descuentos se congelan en la reserva al crearla: cambiar una tarifa después no altera reservas existentes.

## Página pública de reservas y checkout

Cada alojamiento tiene su página en `dominio.com/<slug>` (ej. `/alma-calma`), con buscador a la izquierda y galería, descripción e información a la derecha, igual que BAMO; el huésped completa la reserva en 4 pasos sin crear cuenta.

**Página del alojamiento**

- Columna izquierda fija: nombre, ubicación, campos Llegada · Salida · Huéspedes, botón "Consultar disponibilidad" y enlace "¿Sin fechas definidas? Explorar el calendario".
- Galería con contador (1 / 15), flechas y botón "Ver video"; descripción con "Seguir leyendo".
- Tarjetas de información: check-in, check-out, late checkout, desayuno, mascotas, ubicación (mapa), política de cancelación, otras consideraciones y privacidad.
- Banda de promoción visible (ej. "Quedate 5 noches o más y ahorrá 10%").
- Botón flotante de WhatsApp y SEO: título, descripción y vista previa al compartir por WhatsApp.

**Selectores**

- Calendario en modal con pestañas Llegada / Salida / Huéspedes, preguntas "¿Qué día llegás?" y "¿Qué día te vas?", días no disponibles en gris, Borrar y Buscar.
- Huéspedes: Adultos (desde 13 años), Niños (3 a 12), Bebés (menores de 3) y Mascotas con la regla del alojamiento ("Sin cargo · hasta 2 mascotas" o con cargo por noche); contador de noches.
- "Explorar el calendario": vista mensual que muestra qué fechas tienen lugar y desde qué precio.

**Los 4 pasos**

1. **Unidad y fechas.** Tarjetas por tipo de unidad: fotos con contador, capacidad, camas, precio total por las noches elegidas, botón Elegir (pasa a "✓ 1 unidad" con selector de cantidad). Panel derecho fijo "Tu reserva": unidad, ingreso, egreso con hora, noches y huéspedes, total con desglose desplegable y "Reservás con $X de seña (20%)".
2. **Servicios adicionales.** Extras y experiencias (desayuno, cena, masajes, yoga, visita a la cervecería, AstroBeer) con cantidad y, si tienen horario, elección de turno con cupo. Cupón de descuento.
3. **Tus datos.** Nombre y apellido, email y confirmación, WhatsApp con prefijo de país y confirmación, aviso "Poné el número tal como aparece en WhatsApp", comentarios adicionales.
4. **Pago.** Mercado Pago (confirma al instante), Transferencia bancaria o Reservar por WhatsApp.

**Transferencia**

- Al elegirla se crea un hold de 15 minutos (configurable) y se muestra el aviso "Tu lugar está reservado. Tenés 14:52 para completar la transferencia" con cuenta regresiva.
- Datos bancarios con botón Copiar para alias y CBU, casilla "Declaro haber transferido $X en concepto de seña", aceptación de términos y botón "Confirmar transferencia"; opción de subir el comprobante.
- La reserva queda "Pendiente de verificación" hasta que el dueño marca la seña como recibida.

**Pantalla final**

- Estado de la reserva, unidades, estadía, total, seña, "A pagar en el alojamiento" con desglose de tarifa, recordatorios de horarios y botón para enviar el comprobante por WhatsApp.

**Reglas de negocio**

- Se ofrecen solo tipos de unidad con capacidad para los huéspedes, sin solapamientos, respetando estadía mínima, cerrado a llegada/salida y anticipación mínima.
- Varias unidades en una misma reserva cuando el grupo no entra en una.
- Precio = suma de noches del plan vigente + cargo por mascota + extras − promoción − cupón; seña = % configurable sobre el total, redondeada a $100.
- Un hold vencido libera la unidad automáticamente (tarea programada cada minuto).

## Panel del alojamiento

El panel replica el menú lateral de BAMO (Inicio, Calendario, Reservas, Métricas, Clientes, Ajustes, Ayuda, con selector de alojamiento arriba y el usuario abajo) y suma tres entradas propias: Limpieza, Experiencias y Grupos. En el celular el menú pasa a una barra inferior con Calendario, Reservas, Nueva reserva, Limpieza y Más.

**Inicio**

- Hoy: llegadas, salidas, huéspedes en casa, unidades por limpiar y señas por verificar, cada una con acceso directo.
- Próximos 7 días: ocupación por día y reservas nuevas desde la última visita.
- Alertas: holds por vencer, transferencias declaradas sin verificar, check-ins online incompletos, feriado largo próximo con tarifa sin ajustar.

**Calendario (vista principal)**

- Línea de tiempo horizontal: encabezado con mes y año, días con nombre y número, hoy resaltado, fines de semana y feriados marcados.
- Una fila por tipo de unidad con el precio de cada noche y la estadía mínima (ícono de luna con número); debajo, una fila por unidad física.
- Reservas como barras redondeadas con el nombre del huésped, ícono del canal (Directa, Booking, Airbnb) y puntos de estado (seña pagada, saldo pendiente, check-in hecho).
- Desplazamiento horizontal con arrastre o rueda, botón flotante "← Hoy", salto por mes.
- Clic en una celda vacía: nueva reserva manual o bloqueo. Clic en el precio: edición rápida de tarifa y estadía mínima de ese día o rango.
- Arrastrar una barra a otra unidad o estirar sus extremos para mover o alargar la reserva, con control de solapamiento.

**Ficha de reserva (modal en dos columnas)**

- Izquierda: nombre del huésped (enlace a su ficha), etiquetas de estado (Confirmada, Pendiente, Cancelada) y origen ("Directo · Landing (Transferencia)"), "Seña pagada" y "Falta el saldo · $X", tarjeta Ingreso / Salida con noches, unidades editables, fecha de creación.
- Derecha: Huéspedes (adultos, niños), Extras, Mascotas, Total de la estadía (desplegable), Seña pagada, A pagar en el alojamiento (editable), Pagos registrados, Mails al huésped con estado de envío, check-in online, notas internas e historial de cambios.
- Acciones: Cancelar reserva, WhatsApp (abre el chat con la plantilla elegida), registrar pago, marcar check-in y check-out, reenviar mail, imprimir.

**Reservas**

- Lista filtrable por estado, canal, fechas, unidad y pago, con búsqueda por nombre o código y exportación a CSV.
- Pestañas rápidas: Por verificar, Próximas, En casa, Pasadas, Canceladas.

**Métricas**

- Ocupación %, noches vendidas, ingresos, tarifa promedio por noche (ADR), ingreso por unidad disponible (RevPAR), anticipación promedio, estadía promedio, reservas por canal y uso de cupones; filtros por período y unidad, comparación con el mismo período del año anterior.

**Clientes**

- Ficha por huésped con estadías, gasto total, notas y preferencias, mascotas, últimas conversaciones; etiqueta "Recurrente" desde la segunda estadía; exportación de contactos.

**Ajustes**

- Alojamiento: datos, fotos y video, textos, políticas, horarios, mascotas, desayuno, ubicación.
- Unidades y tipos, tarifas y temporadas, promociones, cupones, extras y experiencias.
- Cobros: % de seña, minutos de bloqueo, datos bancarios, cuenta de Mercado Pago, métodos habilitados.
- Mensajes: plantillas de mail y WhatsApp por evento.
- Equipo: invitar usuarios por email y asignar rol.
- Integración: código para incrustar el buscador en la web propia, dominio propio, colores y logo de la página pública.

**Ayuda**

- Guías cortas por tarea y acceso al WhatsApp de soporte.

## Tarifas, promociones y cupones

El precio de cada noche sale de tres capas, de la más específica a la más general: precio del día (editado en el calendario), luego la temporada que cubre la fecha, luego el precio base del tipo de unidad. Las promociones y el cupón se aplican después, sobre el total de noches.

**Tarifas**

- Precio base por tipo de unidad, con precio distinto para viernes y sábado opcional.
- Temporadas con rango de fechas, precio, estadía mínima y días de llegada permitidos.
- Edición masiva por rango en el calendario: precio, estadía mínima, cerrar a la venta, cerrar a llegada o salida.
- Precio por ocupación opcional: base para 2 personas y recargo por persona adicional.
- Cargo por mascota por noche o por estadía, con máximo de mascotas.

**Promociones automáticas**

| Tipo | Ejemplo | Condición |
| --- | --- | --- |
| Estadía larga | 10% desde 5 noches | noches ≥ N |
| Anticipación | 8% reservando con 30 días | días hasta la llegada ≥ N |
| Último momento | 15% en las próximas 72 h | días hasta la llegada ≤ N |
| Días de semana | 20% de domingo a jueves | todas las noches en días elegidos |

Se aplica la mejor promoción disponible, sin acumular, y la página pública muestra la banda de la principal.

**Cupones**

- Código, porcentaje o monto fijo, vigencia para reservar y para viajar, usos máximos y por huésped, monto mínimo, tipos de unidad válidos, y si se acumula con promociones.
- Generación de cupones únicos en lote para campañas y para el cupón de regreso automático.

**Feriados y fines de semana largos (Argentina)**

- Tabla `holidays` cargada con los feriados nacionales del año y actualizada cada año desde la fuente oficial; el sistema detecta los fines de semana largos.
- En el calendario los feriados se marcan; 30 días antes de cada fin de semana largo aparece una alerta en Inicio con sugerencia de precio y estadía mínima, que se aplica con un toque.

## Pagos y comunicaciones

La seña se cobra directo en la cuenta del alojamiento (Mercado Pago o su CBU): el sistema nunca toca el dinero del huésped, solo registra el cobro y confirma la reserva.

**Estados de una reserva**

| Estado | Cuándo | Bloquea la unidad |
| --- | --- | --- |
| En pago | El huésped está en el paso 4 (hold activo, vence a los 15 min) | Sí, hasta vencer |
| Pendiente de verificación | Declaró la transferencia o pidió reservar por WhatsApp | Sí |
| Confirmada | Seña acreditada (Mercado Pago) o verificada por el dueño | Sí |
| En casa | Check-in marcado | Sí |
| Finalizada | Check-out marcado o fecha pasada | No |
| Cancelada / Vencida | Canceló el dueño o el huésped, o venció el hold sin pago | No |

**Mercado Pago**

- Cada alojamiento conecta su propia cuenta con OAuth de Mercado Pago (el token se guarda cifrado); el sistema crea una preferencia de pago por la seña.
- El webhook de Mercado Pago confirma la reserva al acreditarse; si llega tarde y el hold ya venció, se reintenta asignar la unidad y, si no hay lugar, se marca para devolución y se avisa al dueño.
- Saldo en el alojamiento: se registra a mano (efectivo, transferencia, tarjeta) o con un link de pago del saldo.

**Mails automáticos** (proveedor transaccional, ej. Resend, con dominio del sistema y remitente con el nombre del alojamiento)

| Evento | Destinatario | Contenido |
| --- | --- | --- |
| Reserva recibida | Huésped y dueño | Resumen, datos bancarios si corresponde |
| Reserva confirmada | Huésped | Comprobante, cómo llegar, política de cancelación, link a check-in online |
| Recordatorio 3 días antes | Huésped | Horarios, check-in online pendiente, extras para sumar |
| Día de llegada | Huésped | Ubicación, horario, WhatsApp del alojamiento |
| Después del check-out | Huésped | Pedido de reseña y cupón de regreso |
| Cancelación | Huésped y dueño | Detalle y devolución según política |
| Transferencia declarada | Dueño | Aviso para verificar con botón directo |

Cada mail queda registrado en la ficha ("Confirmación · Enviada jue 6 ago") y el texto es editable con variables (`{nombre}`, `{fecha_ingreso}`, `{saldo}`, etc.).

**Plantillas de WhatsApp en un toque**

- Botón WhatsApp en la ficha con menú de plantillas: confirmación, datos bancarios, cómo llegar, recordatorio de check-in, saldo pendiente, pedido de reseña.
- Abre `wa.me` con el texto ya completado con los datos de la reserva; el dueño solo toca Enviar desde su WhatsApp. Sin costo de API y sin riesgo de bloqueo del número.
- Cada envío queda en el historial de la reserva.
- Futuro opcional: WhatsApp Business API para envíos automáticos, como add-on pago.

## Funcionalidades extra

Estas 11 funciones son la diferencia con BAMO y el argumento de venta: resuelven tareas que hoy el dueño hace por WhatsApp, en papel o de memoria.

1. **Experiencias reservables.** Masajes, yoga, AstroBeer, visita a la cervecería o desayuno como extras con precio, duración, cupo y agenda de turnos (`extra_slots`). Se suman en el paso 2 o después desde un link que llega por mail; el panel tiene una vista Experiencias con la agenda del día y quién viene. También se pueden vender a no huéspedes (ej. un evento de AstroBeer).
2. **Plantillas de WhatsApp en un toque.** Ver Pagos y comunicaciones.
3. **Check-in online.** Link único por reserva: DNI de los adultos, patente del auto, hora estimada de llegada, alergias o pedidos, aceptación de normas del lugar con firma en pantalla. La ficha muestra "Check-in completo" y el dueño recibe todo antes de la llegada.
4. **Estado de cada unidad (limpieza).** Tablero para el personal: cada unidad como tarjeta con estado Sucia · En limpieza · Lista · Fuera de servicio, salidas y llegadas del día y notas ("falta toalla"). El check-out pasa la unidad a Sucia sola; el rol Limpieza solo ve este tablero.
5. **Feriados y fines de semana largos.** Ver Tarifas.
6. **Lista de espera.** Si no hay lugar para las fechas buscadas, el huésped deja nombre, contacto y fechas; cuando una cancelación libera lugar, se avisa por mail en orden de llegada con un link de reserva válido por 2 horas.
7. **Reseñas y cupón de regreso.** Un día después del check-out llega el pedido de reseña con link directo a Google; si la calificación interna es baja (1 a 3), se pide un comentario privado al dueño en lugar de mandarlo a Google. Junto, un cupón único de regreso con vencimiento.
8. **Cotizador de grupos y retiros.** Formulario público "Grupos y eventos" (cantidad de personas, fechas, uso de salón, comidas) y, en el panel, armado del presupuesto con varias unidades, espacios y comidas; se envía como link con botón Aceptar que crea la reserva grupal con seña.
9. **Vouchers de regalo.** Página "Regalá una escapada": el comprador elige monto o estadía, paga por Mercado Pago y recibe un voucher en PDF con código y diseño del alojamiento; el destinatario lo usa como medio de pago al reservar, con saldo restante.
10. **Resumen semanal.** Los lunes a las 8 h, mail al dueño con ocupación de la semana, ingresos, llegadas, señas pendientes y comparación con la semana anterior, más un link al panel.
11. **Integración con la web propia.** Un script para incrustar el buscador y el botón Reservar en cualquier web (ej. la web nueva de Alma Calma), con colores y tipografía del alojamiento, y la opción de usar un dominio propio (`reservas.almacalma.com.ar`) para la página pública.

**Funciones de plataforma (para revender)**

- Alta de un alojamiento nuevo por Fer en minutos: importa datos, crea dueño y envía invitación.
- Panel de superadministrador: alojamientos, estado del abono, uso, soporte con acceso "ver como" (queda en el registro de auditoría).
- Cobro del abono mensual por Mercado Pago (suscripción) con 30 días de prueba y bloqueo suave del panel si el abono vence (la página pública sigue funcionando 7 días más).

## Diseño

Replicamos la arquitectura de pantallas y los patrones de interacción de BAMO (dónde está cada cosa y cómo se usa), pero con nombre, logo, paleta, tipografía, íconos y código propios: no se copian assets, textos de marketing ni código de BAMO.

**Patrones que se mantienen igual**

- Menú lateral claro con selector de alojamiento arriba, usuario abajo y ítems con ícono de línea.
- Calendario en línea de tiempo con precios por noche sobre cada fila y reservas como barras redondeadas.
- Ficha de reserva en modal de dos columnas (resumen a la izquierda en tono crema, detalle a la derecha), acciones al pie.
- Página pública con buscador en tarjeta a la izquierda, galería grande a la derecha y tarjetas de información.
- Reserva en 4 pasos con barra de progreso numerada y resumen "Tu reserva" fijo a la derecha.
- Calendario y huéspedes en modal centrado con pestañas, contadores redondos +/−.

**Identidad propia (propuesta inicial)**

| Token | Valor |
| --- | --- |
| Fondo | crema cálido `#F6F2EA` |
| Superficie | blanco `#FFFFFF`, bordes `#E7E0D3`, radio 14 px |
| Primario | verde bosque `#2F5D4E` (botones, selección) |
| Acento | terracota `#C9774B` (promos, alertas suaves) |
| Texto | `#1F2421` principal, `#6B6F69` secundario |
| Tipografía | Inter para interfaz; display con títulos en 600 |
| Estados | confirmada verde, pendiente ámbar, cancelada rojo suave |

**Personalización por alojamiento**

- La página pública toma logo, color primario y fuente del alojamiento (Alma Calma: crema, Cormorant y su isologo) para que empalme con su web.
- El panel mantiene siempre la identidad del sistema, para que todos los clientes reciban la misma herramienta.

**Componentes**

- shadcn/ui sobre Tailwind como base, con tema propio; íconos Lucide.
- Componentes propios: `Timeline` del calendario, `BookingModal`, `DateRangeModal`, `GuestCounter`, `UnitCard`, `BookingSummary`, `StepProgress`, `PaymentOption`, `CountdownBanner`, `CopyField`.

## Fases y prompts para Codex

Son 10 fases; cada una termina con algo que se puede probar y un criterio de aceptación. Copiá el prompt de la fase en Codex con este documento y el `AGENTS.md` en el repo; no pases a la siguiente sin que la anterior cumpla su criterio.

**Fase 0 · Base del proyecto**

```
Leé AGENTS.md. Creá el monorepo del sistema de reservas: Next.js (App Router, TypeScript estricto, Tailwind, shadcn/ui, Lucide) preparado para desplegar en Cloudflare con el adaptador oficial de OpenNext, y una carpeta supabase/ con migraciones. Configurá ESLint, Prettier, Vitest y Playwright. Estructura: app/(public)/[slug] para la página de reservas, app/(panel)/panel para el panel, app/(platform)/admin para superadmin, lib/ para dominio (pricing, availability, dates en America/Argentina/Cordoba), components/ui y components/booking. Agregá el tema de diseño con los tokens del documento. Variables de entorno en .env.example. Aceptá: npm run build pasa, la home muestra una página de estado y hay un workflow de GitHub que corre lint y tests.
```

**Fase 1 · Base de datos, usuarios y multialojamiento**

```
Leé AGENTS.md y la sección Modelo de datos. Escribí las migraciones de Supabase para todas las tablas listadas, con montos en centavos (bigint), fechas date, timestamps timestamptz y property_id en cada tabla de negocio. Activá RLS en todas: un usuario solo accede a filas de los alojamientos donde es member, según su rol (owner, reception, housekeeping); superadmin por claim. Creá la restricción de exclusión con btree_gist sobre (unit_id, daterange(check_in, check_out)) que cubra booking_units activas, blocks y holds vigentes. Auth con Supabase (email con link mágico y contraseña). Seeds: el alojamiento Alma Calma con sus tipos y unidades de ejemplo. Aceptá: tests de pgTAP o SQL que prueban que un usuario de otro alojamiento no lee nada y que dos reservas solapadas en la misma unidad fallan.
```

**Fase 2 · Motor de disponibilidad y precios**

```
Leé las secciones Página pública y Tarifas. Implementá en Postgres (funciones SQL o RPC) y en lib/ la función quote(property, check_in, check_out, adultos, niños, bebés, mascotas, extras, cupón) que devuelve los tipos de unidad disponibles, el precio por noche con la jerarquía día > temporada > base, cargo por mascota, promoción aplicada (la mejor, sin acumular), cupón, total, seña (% del alojamiento redondeado a $100) y saldo. Respetá estadía mínima, cerrado a llegada/salida y capacidad, y permití combinar varias unidades. Aceptá: tests unitarios con casos de fines de semana largos, 5 noches con 10%, cupón con monto mínimo y grupo que necesita 2 unidades.
```

**Fase 3 · Página pública y reserva en 4 pasos**

```
Leé Página pública y Diseño. Construí app/(public)/[slug] con buscador fijo a la izquierda, galería con video, descripción con Seguir leyendo, tarjetas de información, banda de promoción y metadatos para compartir. Modales DateRangeModal y GuestCounter. Flujo de 4 pasos con StepProgress y BookingSummary fijo: unidad y fechas, servicios adicionales con cupón, datos con confirmación de email y WhatsApp, y pago. Al entrar al paso 4 crea un hold de N minutos vía RPC; transferencia muestra CountdownBanner, CopyField de alias y CBU, declaración, términos y subida opcional de comprobante, y crea la reserva Pendiente de verificación; Reservar por WhatsApp crea la reserva pendiente y abre wa.me con el resumen. Pantalla final con desglose. Tarea programada (pg_cron) que vence holds cada minuto. Todo responsive desde 360 px. Aceptá: test de Playwright de una reserva completa por transferencia y verificación de que el hold vencido libera la unidad.
```

**Fase 4 · Panel: calendario y ficha de reserva**

```
Leé Panel del alojamiento. Layout del panel con menú lateral (Inicio, Calendario, Reservas, Métricas, Clientes, Limpieza, Experiencias, Grupos, Ajustes, Ayuda), selector de alojamiento y barra inferior en celular. Componente Timeline: filas por tipo con precio y estadía mínima por día, filas por unidad, reservas como barras con nombre, canal y puntos de estado, scroll horizontal virtualizado, botón Hoy, salto por mes, feriados marcados. Clic en celda vacía crea reserva manual o bloqueo; clic en precio edita tarifa y estadía mínima del día o rango; arrastrar mueve o alarga validando solapamiento. BookingModal de dos columnas con todos los datos y acciones (cancelar, registrar pago, check-in, check-out, WhatsApp con plantilla, notas, historial). Cambios en tiempo real con Supabase Realtime. Aceptá: crear, mover, alargar y cancelar una reserva desde el calendario sin recargar, con el audit_log registrando cada cambio.
```

**Fase 5 · Reservas, clientes, inicio, métricas y ajustes**

```
Leé Panel del alojamiento y Tarifas. Lista de Reservas con filtros, pestañas rápidas, búsqueda y exportación CSV. Clientes con ficha, estadías, gasto y etiqueta Recurrente. Inicio con hoy, próximos 7 días y alertas. Métricas: ocupación, noches, ingresos, ADR, RevPAR, anticipación, estadía promedio, canal y cupones con comparación interanual. Ajustes completos: alojamiento, unidades y tipos, tarifas y temporadas con edición masiva, promociones, cupones (incluida generación en lote), extras, cobros, mensajes y equipo con invitaciones por rol. Aceptá: un dueño nuevo configura su alojamiento entero desde Ajustes sin tocar la base.
```

**Fase 6 · Mercado Pago y mensajes**

```
Leé Pagos y comunicaciones. OAuth de Mercado Pago por alojamiento con token cifrado; preferencia de pago por la seña y Edge Function de webhook idempotente que confirma la reserva, registra el pago y maneja el pago tardío con hold vencido. Mails transaccionales con Resend y plantillas editables con variables, registrados en message_log y visibles en la ficha; tareas programadas para recordatorio 3 días antes, día de llegada y post check-out. Plantillas de WhatsApp que arman links wa.me desde la ficha. Aceptá: pago de prueba en sandbox de Mercado Pago confirma la reserva y dispara el mail de confirmación.
```

**Fase 7 · Extras de operación**

```
Leé Funcionalidades extra puntos 1, 3, 4 y 5. Experiencias reservables con extra_slots y cupos, venta a no huéspedes y vista de agenda en el panel. Check-in online por link único con DNI, patente, hora de llegada, normas y firma en canvas. Tablero de Limpieza por unidad con estados, cambios automáticos al check-out y rol housekeeping restringido. Feriados de Argentina en holidays, detección de fines de semana largos y alerta en Inicio con sugerencia aplicable. Aceptá: el rol limpieza solo ve su tablero y el check-out marca la unidad como sucia.
```

**Fase 8 · Extras de venta**

```
Leé Funcionalidades extra puntos 6 a 11. Lista de espera con aviso automático y link de 2 horas. Pedido de reseña con filtro de calificación y cupón de regreso único. Cotizador de grupos público y armado de presupuesto en el panel con aceptación online. Vouchers de regalo con compra por Mercado Pago, PDF y canje como medio de pago con saldo. Resumen semanal por mail los lunes 8 h. Script embebible del buscador con colores del alojamiento y soporte de dominio propio. Aceptá: un voucher comprado se canjea parcialmente en una reserva y conserva el saldo.
```

**Fase 9 · Plataforma y lanzamiento**

```
Leé Funciones de plataforma. Panel /admin de superadmin con alta asistida de alojamientos, estado de abono, uso y acceso ver como auditado. Suscripción mensual por Mercado Pago con 30 días de prueba y bloqueo suave por falta de pago. Landing de venta del sistema. Monitoreo de errores (Sentry), backups verificados, política de privacidad y términos. Migración de las reservas actuales de Alma Calma desde un CSV. Aceptá: alta de un segundo alojamiento de prueba en menos de 10 minutos y ninguna fuga de datos entre ambos en los tests de RLS.
```

**Fase 10 (después) · Booking y Airbnb**

- Importación y exportación de calendarios iCal por unidad cada 15 minutos, con bloqueos de origen externo; luego channel manager en tiempo real como add-on.

## Archivo de contexto y ahorro de créditos

Guardá este texto como `AGENTS.md` en la raíz del repo (Codex lo lee solo) y una copia como `CLAUDE.md` (lo lee Claude Code): así ninguno reconstruye el contexto en cada sesión.

```markdown
# Sistema de reservas multialojamiento

Motor de reservas directas para alojamientos (cabañas, bungalows, posadas) en Argentina, multialojamiento y para revender. Primer cliente: Alma Calma (Agua de Oro, Córdoba). El documento de producto completo está en docs/producto.md: leelo antes de cada fase.

## Stack
- Next.js App Router + TypeScript estricto + Tailwind + shadcn/ui + Lucide, desplegado en Cloudflare con el adaptador OpenNext, conectado a GitHub.
- Supabase: Postgres con RLS, Auth, Storage (fotos), Edge Functions (webhooks de Mercado Pago, mails), pg_cron (holds, recordatorios, resumen semanal), Realtime (calendario).
- Mercado Pago (OAuth por alojamiento), Resend (mails), Sentry (errores).

## Reglas que no se rompen
- Toda tabla de negocio lleva property_id y RLS. Nunca usar la service key en el navegador.
- Montos en centavos (bigint). Fechas de estadía como date; noches = check_out - check_in. Zona horaria America/Argentina/Cordoba.
- Disponibilidad y precios solo se calculan en el servidor (quote). El cliente nunca envía precios.
- Sin solapamientos: restricción de exclusión sobre (unit_id, daterange). Precios congelados en la reserva al crearla.
- Webhooks idempotentes. Todo cambio de reserva escribe en audit_log.
- Textos de interfaz en español rioplatense (vos), montos con formato $ 12.345.
- Mobile first: todo usable desde 360 px.

## Estructura
- app/(public)/[slug]: página de reservas y flujo de 4 pasos
- app/(panel)/panel: panel del alojamiento
- app/(platform)/admin: superadmin
- lib/: dominio (pricing, availability, dates, money)
- supabase/migrations, supabase/functions

## Forma de trabajo
- Una fase por vez, según docs/producto.md. Cada fase termina con tests que pasan y su criterio de aceptación cumplido.
- Commits chicos con mensaje en español. No agregar dependencias sin justificarlo en el PR.
```

Guardá también este documento exportado como `docs/producto.md` en el repo (desde el menú del documento: exportar a Markdown).

**Cómo gastar menos créditos**

- **Codex escribe; Claude Code revisa.** Usá Claude Code solo para destrabar un error concreto o revisar un PR, nunca para escribir una fase entera.
- **Tareas chicas y acotadas.** "Arreglá el cálculo de seña en lib/pricing.ts, el test X falla con este error" cuesta mucho menos que "revisá el proyecto".
- **Pasá el error exacto** (mensaje, archivo y línea) en lugar de pedirle que lo busque.
- **Sesiones cortas:** una sesión por problema; al terminar, cerrala. Si se alarga, compactá el historial o empezá una nueva.
- **Modelos más livianos para lo rutinario** (revisiones simples, renombres, tests) y el más potente solo para decisiones de arquitectura o bugs difíciles.
- **Volvé a este chat** para diseño, decisiones y nuevos prompts: es donde está todo el contexto del producto.

## Decisiones pendientes y próximos pasos

Falta definir cinco cosas antes o durante la fase 0; ninguna frena el arranque.

- [ ] **Nombre y dominio del producto:** hace falta para el repo, la marca del panel y el dominio de las páginas públicas (`nombre.com/alma-calma`).
- [ ] **Precio de reventa:** BAMO cobra $35.000 por mes todo incluido y +$10.000 el channel manager ([soybamo.com](https://soybamo.com)); definir si igualamos, cobramos menos para entrar o sumamos un plan superior con los extras.
- [ ] **Datos reales de Alma Calma:** tipos y unidades con capacidad y camas, tarifas por temporada, % de seña, política de cancelación, datos bancarios y cuenta de Mercado Pago de Roly.
- [ ] **Proveedor de mails:** Resend propuesto; requiere el dominio del producto verificado.
- [ ] **Migración desde BAMO:** exportación de las reservas futuras de Alma Calma para importarlas en la fase 9.

**Próximos pasos**

1. Crear el repo en GitHub y los proyectos de Supabase (desarrollo y producción) y Cloudflare.
2. Subir `AGENTS.md`, `CLAUDE.md` y este documento como `docs/producto.md`.
3. Correr la fase 0 en Codex y validar el criterio de aceptación.
4. Seguir fase por fase; ante dudas de diseño o un nuevo prompt, volver a este chat.
