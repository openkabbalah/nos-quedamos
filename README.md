# Nos Quedamos

Monorepo con Next.js en la raíz y Supabase en `supabase/`. La home verifica por HTTP la página pública de ejemplo (`/alma-calma`) y los accesos al panel (`/panel`) y superadmin (`/admin`). Esta verificación indica que las páginas responden. No comprueba la conexión a la base.

## Desarrollo

Usá Node.js 24 y ejecutá `npm ci` y `npm run dev`. Abrí http://localhost:3000. Para configurar integraciones, copiá `.env.example` a `.env.local`. La página de estado funciona sin credenciales. Solo las variables con prefijo `NEXT_PUBLIC_` pueden exponerse al navegador.

- `npm run lint` y `npm run format:check` verifican el código. `npm run format` aplica Prettier.
- `npm test` ejecuta Vitest.
- Instalá Chromium con `npx playwright install chromium` o definí `CHROMIUM_PATH` con la ruta del ejecutable. Corré `npm run build` y después `npm run test:e2e`. Playwright arranca el servidor de producción en el puerto 3100.

## Estructura y dependencias

- App Router y React sirven las tres áreas. Tailwind y PostCSS generan los estilos. Fontsource sirve Inter localmente y Lucide aporta los íconos. El botón shadcn/ui usa Radix Slot para enlaces, CVA para variantes y clsx con tailwind-merge para combinar clases.
- `lib/` define fechas civiles de Córdoba, montos en centavos y contratos de solicitud y respuesta. El cálculo de disponibilidad y precios se implementará en el servidor.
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
- El dueño administra su sede y equipo. Las altas con precios congelados quedan reservadas al backend de cotización de la fase 2. Recepción gestiona huéspedes, check-ins, bloqueos, mensajes y reservas, sin acceso a pagos, auditoría ni ajustes. Limpieza consulta llegadas y salidas de Córdoba mediante `cleaning_board` y escribe con `set_cleaning`. Solo el backend escribe la auditoría. Los importes se expresan en centavos y las reservas conservan precios por noche.
- La exclusión compartida en `private.occupancy` usa intervalos de llegada inclusiva y salida exclusiva. En pago, el hold protege la unidad. Para confirmar, eliminá el hold y activá la reserva en la misma transacción. Una nueva ocupación retira holds vencidos del índice de esa unidad. La consulta de disponibilidad deberá filtrar `expires_at > now()` y la limpieza periódica de la tabla de holds corresponde a la fase 3.

### Pruebas SQL

En Supabase local con migraciones y seed aplicados ejecutá `psql "$DATABASE_URL" -X -v ON_ERROR_STOP=1 -f supabase/tests/access.sql`. La prueba revierte sus datos al terminar. El workflow usa PostgreSQL 17 vacío e instala primero `supabase/tests/bootstrap.sql` para simular los roles y funciones de Auth. Nunca ejecutes ese bootstrap sobre Supabase.
