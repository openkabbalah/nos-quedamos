# Nos Quedamos

Monorepo con Next.js en la raíz y Supabase en `supabase/`. La home verifica por HTTP la página pública de ejemplo (`/alma-calma`) y los accesos al panel (`/panel`) y superadmin (`/admin`). Esta verificación indica que las páginas responden. No comprueba la conexión a la base.

## Desarrollo

Usá Node.js 24 y ejecutá `npm ci` y `npm run dev`. Abrí http://localhost:3000. Para configurar integraciones, copiá `.env.example` a `.env.local`. La página de estado funciona sin credenciales. Solo las variables con prefijo `NEXT_PUBLIC_` pueden exponerse al navegador.

- `npm run lint` y `npm run format:check` verifican el código. `npm run format` aplica Prettier.
- `npm test` ejecuta Vitest.
- Instalá Chromium con `npx playwright install chromium` o definí `CHROMIUM_PATH` con la ruta del ejecutable. Corré `npm run build` y después `npm run test:e2e`. Playwright arranca el servidor de producción en el puerto 3100.

## Estructura y dependencias

- App Router y React sirven las tres áreas. Tailwind y PostCSS generan los estilos. Fontsource sirve Inter localmente y Lucide aporta los íconos. El botón shadcn/ui usa Radix Slot para enlaces, CVA para variantes y clsx con tailwind-merge para combinar clases.
- `lib/` define fechas civiles de Córdoba, montos en centavos y contratos de solicitud y respuesta. El servidor calcula disponibilidad y precios con la función SQL `public.quote`.
- ESLint, TypeScript, Prettier, Vitest y Playwright verifican tipos, convenciones y comportamiento en CI.

## Cloudflare Workers

El adaptador OpenNext empaqueta Next.js para Workers. Wrangler ejecuta la vista previa y publica el Worker. Usá `npm run build:cf` para generar `.open-next/worker.js` y `npm run preview` para probarlo localmente. Para publicar desde GitHub, conectá el repositorio a Workers Builds, elegí la raíz y la rama main, configurá `npm run build:cf` como comando de build y `npx opennextjs-cloudflare deploy` como comando de publicación. Para publicar desde una terminal autenticada usá `npm run deploy`.

Mantené el nombre del servicio WORKER_SELF_REFERENCE igual al del Worker. Separá las variables públicas de compilación y los secretos de ejecución por entorno.

## Supabase y acceso del equipo

1. Para desarrollo local usá Docker, `supabase init` si falta el archivo de configuración y `supabase start`. Las migraciones requieren PostgreSQL con Auth y la extensión btree_gist. El seed de Alma Calma trae dos tipos, cuatro unidades y tarifas ilustrativas. No crea credenciales.
2. En `.env.local` configurá `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `NEXT_PUBLIC_APP_URL` para el mismo entorno. Reiniciá Next.js. El cliente de servidor usa la clave publicable y la sesión del usuario para aplicar RLS. Nunca expongas la clave secreta.
3. Habilitá email y contraseña en Supabase Auth. Configurá Site URL con el origen de la app y autorizá los destinos `http://localhost:3000/auth/callback?next=%2Fpanel` y `http://localhost:3000/auth/callback?next=%2Fadmin` en desarrollo. Repetí con el origen de cada despliegue. Mantené la plantilla de enlace mágico con `{{ .ConfirmationURL }}`. Abrí el enlace en el navegador que inició la solicitud para completar PKCE.
4. Creá una cuenta de prueba con email confirmado en Auth. Para asignarle acceso, ejecutá en el editor SQL del entorno de desarrollo con el correo elegido

```sql
insert into public.members (user_id, property_id, role)
select u.id, p.id, 'owner'
from auth.users u cross join public.properties p
where u.email = 'equipo@example.test' and p.slug = 'alma-calma';
```

5. Probá ambos ingresos en `/panel`. Para probar `/admin`, asigná desde Auth Admin el claim `app_metadata.role = "superadmin"` a una cuenta de plataforma y renová la sesión. El enlace mágico usa cuentas existentes. El formulario queda desactivado si faltan las variables de Supabase.

`@supabase/supabase-js` implementa Auth y las consultas con RLS. `@supabase/ssr` persiste la sesión en cookies. Se conserva el middleware Edge para renovar sesiones porque OpenNext todavía considera experimental el runtime Node de `proxy.ts`.

### Datos y permisos

- La organización puede tener varias sedes. Su `property_id` indica la sede principal. Creá organización y primera propiedad en una transacción con UUID conocidos. La clave diferida comprueba su relación al confirmar. En `properties`, `property_id` es el propio `id`.
- El dueño administra su sede y equipo. Las altas con precios congelados quedan reservadas al servidor. Recepción gestiona huéspedes, check-ins, bloqueos, mensajes y reservas, sin acceso a pagos, auditoría ni ajustes. Limpieza consulta llegadas y salidas de Córdoba mediante `cleaning_board` y escribe con `set_cleaning`. Solo el backend escribe la auditoría. Los importes se expresan en centavos y las reservas conservan precios por noche.
- La exclusión compartida en `private.occupancy` usa intervalos de llegada inclusiva y salida exclusiva. En pago, el hold protege la unidad. Para confirmar, eliminá el hold y activá la reserva en la misma transacción. Una nueva ocupación retira holds vencidos del índice de esa unidad. La cotización filtra `expires_at > statement_timestamp()` y pg_cron ejecuta `public.expire_holds()` cada minuto.

### Pruebas SQL

En Supabase local con migraciones y seed aplicados ejecutá `psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/access.sql`. La prueba revierte sus datos al terminar. El workflow usa PostgreSQL 17 vacío e instala primero `supabase/tests/bootstrap.sql` para simular los roles y funciones de Auth. Nunca ejecutes ese bootstrap sobre Supabase.

## Cotización de una estadía

Aplicá las migraciones y configurá `SUPABASE_SECRET_KEY` solo en el servidor. Desde código de servidor podés pedir una cotización para el seed de Alma Calma.

```ts
import { quote } from "@/lib/pricing"

const options = await quote({
  propertyId: "10000000-0000-4000-8000-000000000001",
  checkIn: "2099-05-22",
  checkOut: "2099-05-25",
  adults: 3,
  children: 2,
  babies: 0,
  pets: 0,
  extras: [],
})
```

`quote` devuelve alternativas ordenadas por total. Una lista vacía indica que no hay opciones para esa solicitud. Cada alternativa incluye cantidades por tipo, stock disponible durante toda la estadía, capacidad por unidad y precios por noche y unidad con su origen. El recargo por ocupación es por tipo y noche para la cantidad elegida. Los montos son centavos en `bigint` y viajan como texto en JSON. La cotización no genera holds ni consume cupones. La creación del hold vuelve a verificar stock, cupos e importes en una sola transacción.

### Reglas de cálculo

- Solo adultos y niños ocupan plazas. Se combinan tipos y cantidades sin unidades sobrantes. Se incluyen todas las plazas salvo que el tipo defina `included_guests`. Los huéspedes adicionales se asignan al recargo más bajo disponible.
- Se usa `active_plan_id` o, en su defecto, el primer plan creado. La tarifa diaria prevalece sobre la temporada y luego se usa la base de viernes y sábado si existe o la base habitual. Entre temporadas superpuestas gana la de inicio más reciente. Rige la mayor estadía mínima de las noches involucradas. La salida solo se comprueba por cierre de salida. Las fechas de temporada son inclusivas y los días ISO van de 1 (lunes) a 7 (domingo).
- La anticipación se mide en días de calendario de Córdoba. Las promociones usan `conditions` según su tipo. Para `long_stay` usá `{"min_nights":5}`, para `early` usá `{"min_days":30}`, para `last_minute` usá `{"max_days":3}` y para `weekdays` usá `{"days":[7,1,2,3,4]}`.
- El mínimo del cupón se evalúa sobre las noches con recargos de ocupación, antes de descuentos. Un cupón acumulable se calcula sobre el neto de la mejor promoción. Si no se acumula se conserva el mayor ahorro, con preferencia por la promoción en caso de empate. Se exige que todos los tipos estén habilitados y todas las noches dentro de la vigencia de viaje. Un límite individual exige un `guestId` verificado por el servidor.
- Cada mascota paga `pet_fee` una vez o por noche según `pet_per_night`. Configurá `max_pets` para habilitar mascotas. Los extras aceptan `id`, `quantity` y, cuando corresponda, `slotId`. La cantidad multiplica el precio por estadía, noche, persona o turno. Los turnos deben tener cupo y caer en una fecha de la estadía. Los extras inválidos producen un error.
- Los descuentos no alcanzan extras ni mascotas. La seña se calcula sobre el alojamiento después de ambos descuentos, sin extras ni mascotas. Se redondea al múltiplo de $100 más cercano, sin superar el total.

`npm test` ejecuta las migraciones con PGlite y prueba el cliente TypeScript contra PostgreSQL en memoria. Para verificar permisos, límites y cupos en PostgreSQL local, ejecutá también `psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/quote.sql` sobre una instancia de prueba con el seed original.

## Reservas públicas

Para ver la demo sin credenciales, ejecutá `npm run build` y abrí dos terminales. En la primera corré `node e2e/database.mjs`. En la segunda ejecutá `SUPABASE_SERVER_URL=http://127.0.0.1:3102 SUPABASE_SECRET_KEY=test-only npm start`. Entrá a http://localhost:3000/alma-calma. La base en memoria se reinicia al cerrar la primera terminal. Usá solo datos de prueba. El cupón de ejemplo es `SIERRAS`.

Para una instancia local de Supabase con el seed inicial podés aplicar una vez `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/demo.sql`. Las imágenes de la demo son ilustraciones generadas y el video es una secuencia de esas imágenes. Los datos bancarios y de contacto de la demo son ficticios. No cargues el archivo de demo en producción.

### Configuración de un alojamiento

- Configurá las variables de Supabase y el origen público de la aplicación. El servidor consulta las RPC con la clave secreta. El navegador solo recibe campos públicos, opciones cotizadas y los datos de pago del hold que creó.
- Configurá `gallery`, `video_url`, `logo_url`, `brand_color`, datos informativos y políticas en `properties`. Para habilitar transferencias guardá `alias` y `cbu` en `bank_details`. Para WhatsApp usá el número internacional del alojamiento con código de país. La galería y el video deben usar URLs accesibles públicamente.
- Al entrar al pago, `begin_checkout` recalcula la alternativa elegida, congela los importes y retiene unidades, turnos y usos de cupón por `hold_minutes` minutos. `finish_checkout` transforma el bloqueo en una reserva pendiente. Una declaración de transferencia no acredita el pago. WhatsApp abre el resumen para que el huésped lo envíe.
- Los comprobantes van al bucket privado `booking-receipts` de Supabase Storage. Se admiten PDF, PNG y JPEG de hasta 5 MB. Si la base de desarrollo no tiene Storage, la migración omite el bucket. El servidor de pruebas simula la recepción de archivos sin guardarlos.
- En Supabase verificá que exista el trabajo `expire-booking-holds` en `cron.job`. La migración configura la tarea cuando está disponible pg_cron. En PostgreSQL sin la extensión, ejecutá `select public.expire_holds();` para probar manualmente el vencimiento.
- `npm run test:e2e` usa los puertos locales 3100 y 3102. Ejecuta las migraciones y funciones en PGlite, intercepta WhatsApp y simula las interfaces HTTP de PostgREST y Storage. Las pruebas SQL de `supabase/tests/checkout.sql` cubren varias unidades, liberación de cupos y cupones, confirmación tardía y reintentos.

## Panel y calendario

Después de aplicar las migraciones, iniciá sesión en `/panel` con un usuario de `members`. El selector solo muestra alojamientos habilitados para la cuenta. El dueño y recepción pueden crear reservas, moverlas, cambiar fechas y administrar bloqueos. Las tarifas, los cobros y las correcciones de saldo requieren dueño o superadmin. Limpieza recibe únicamente su tablero operativo.

- El calendario consulta ventanas de 75 días y dibuja las columnas visibles con un margen de dos días. Usá la rueda, arrastrá el fondo o elegí mes y año. Los feriados provienen de `holidays`.
- Elegí una celda libre para crear una reserva manual o un bloqueo. El precio de la reserva se obtiene con `quote`. Elegí un precio para editar por día o rango inclusivo.
- Arrastrá el centro de la barra para mover la asignación o los extremos para ajustar fechas. También podés hacerlo en la ficha. En una reserva de varias unidades, las fechas aplican a todas. El traslado conserva los importes congelados. Al estirar se conservan las noches en común y se cobran las nuevas según la tarifa vigente, manteniendo el descuento y la seña originales. Los cambios se rechazan si hay solapamientos, capacidad insuficiente o una versión más nueva.
- La ficha registra pagos, cambios de estado y notas. WhatsApp prepara el texto y registra la apertura del chat. El reenvío de un correo abre el cliente de correo local. Ninguna de esas acciones registra una entrega confirmada.

### Tiempo real y pruebas locales

La migración agrega `public.panel_changes` a la publicación `supabase_realtime` cuando existe. En Supabase verificá que esa tabla esté habilitada en Realtime. La señal contiene solamente `property_id` y `revision`. El cliente vuelve a leer los datos con la sesión del equipo, también al recuperar el foco y cada 30 segundos. Las funciones verifican la membresía y el rol independientemente del menú.

Para probar sin servicios externos, ejecutá `npm run build` en un entorno sin variables de un proyecto real y luego `node e2e/database.mjs`. En otra terminal iniciá la app con

```sh
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3102 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local SUPABASE_SERVER_URL=http://127.0.0.1:3102 SUPABASE_SECRET_KEY=test-only npm start
```

Abrí dos ventanas de `/panel` y usá la cuenta ficticia `panel@example.test` con contraseña `demo-local`. Estos datos existen solo en el servidor de prueba local. El servidor usa PGlite y emula Auth, PostgREST y el transporte de Realtime con `ws`, una dependencia de desarrollo. Cerralo al terminar.

`supabase/tests/panel.sql` prueba las RPC, permisos, auditoría, control de versiones y solapamientos. `e2e/panel.spec.ts` comprueba el arrastre, los cambios entre ventanas y la ficha a tamaño de escritorio y a 360 px.

## Gestión del alojamiento · fase 5

Con una cuenta de dueño asignada a una sede vacía, entrá en **Panel → Ajustes**.

1. Completá Alojamiento y Cobros. Usá un enlace único, horarios locales y al menos un método de cobro. Podés pegar URL de imágenes o subir fotos públicas a Storage. Usá una URL para el video.
2. Creá tipos con su precio base y asignales unidades físicas. Configurá temporadas y usá Tarifas para reemplazar o quitar excepciones diarias por rango inclusivo. Un día prevalece sobre la temporada para el precio. Se siguen respetando las restricciones de llegada y la estadía mínima de la temporada.
3. Agregá promociones, cupones, extras y plantillas. Para un lote, indicá un prefijo y una cantidad de hasta 200. Los códigos quedan disponibles para exportar. El límite por huésped se valida al comenzar el pago con el correo del contacto.
4. En Equipo elegí el rol y el correo. Agregá la ruta `/auth/invitacion` del origen configurado con `NEXT_PUBLIC_APP_URL` a las URL de redirección de Supabase Auth. Las plantillas de invitación y enlace mágico deben usar `{{ .ConfirmationURL }}`. La invitación pendiente otorga acceso al entrar al panel con ese correo verificado dentro de los 7 días. Se puede revocar antes del ingreso. Configurá las variables públicas al compilar.
5. Revisá la página pública desde Ajustes. El correo de Mercado Pago es de referencia hasta la conexión OAuth de fase 6. El dominio propio se guarda como dato de configuración hasta la fase de integración.

### Cómo se cuentan las estadías

Reservas y Clientes consultan el historial del alojamiento, sin el límite de fechas del calendario. Los contactos se agrupan por correo normalizado o, si falta, teléfono o identificador de ficha. El gasto y la etiqueta Recurrente cuentan estadías en casa y finalizadas. Inicio recuerda la última visita por cuenta, sede y navegador.

Métricas incluye las reservas confirmadas, en casa y finalizadas que cruzan el período. Una reserva múltiple cuenta una vez por canal y cupón. Cada noche de cada unidad se cuenta por separado. Los ingresos representan ventas, no cobros de caja. Se distribuyen según los precios congelados de las noches, conservando los centavos al separar unidades o períodos. ADR y RevPAR excluyen los adicionales y descuentan promociones y cupones. La disponibilidad usa el inventario actual menos bloqueos registrados. La comparación ajusta el 29 de febrero al 28 del año anterior.

Las pruebas locales simulan el transporte de Storage y Auth. Las pruebas SQL verifican permisos sobre carpetas de fotos, activación por correo verificado y restricciones de rol. No se envían correos reales.
