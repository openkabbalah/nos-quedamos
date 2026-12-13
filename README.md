# Nos Quedamos

Monorepo con la app Next.js en la raíz y Supabase en `supabase/`. La fase 0 permite verificar por HTTP las vistas de ejemplo de reservas (`/alma-calma`), panel (`/panel`) y superadmin (`/admin`) desde `/`. Las vistas son públicas y no contienen datos privados. Antes de incorporar datos al panel y a superadmin hay que implementar autenticación y autorización.

## Desarrollo

Usá Node.js 24 y ejecutá `npm ci` y `npm run dev`. Abrí http://localhost:3000. Para configurar integraciones, copiá `.env.example` a `.env.local`. La página de estado funciona sin credenciales. Solo las variables con prefijo `NEXT_PUBLIC_` pueden exponerse al navegador.

- `npm run lint` y `npm run format:check` verifican el código. `npm run format` aplica Prettier.
- `npm test` ejecuta Vitest.
- Instalá Chromium con `npx playwright install chromium` o definí `CHROMIUM_PATH` con la ruta del ejecutable. Corré `npm run build` y después `npm run test:e2e`. Playwright arranca el servidor de producción en el puerto 3100.

## Estructura y dependencias

- App Router y React sirven las tres áreas. Tailwind y PostCSS generan los estilos. Fontsource sirve Inter localmente y Lucide aporta los íconos. El botón shadcn/ui usa Radix Slot para enlaces, CVA para variantes y clsx con tailwind-merge para combinar clases.
- `lib/` define fechas civiles de Córdoba, montos en centavos y contratos de solicitud y respuesta. El cálculo de disponibilidad y precios se implementará en el servidor.
- La migración inicial habilita btree_gist para restricciones de exclusión posteriores. Podés aplicarla en una instancia local con Supabase CLI y Docker mediante `supabase init` (una vez) y `supabase start`. Las tablas y políticas RLS corresponden a la fase 1.
- ESLint, TypeScript, Prettier, Vitest y Playwright verifican tipos, convenciones y comportamiento en CI.

## Cloudflare Workers

El adaptador OpenNext empaqueta Next.js para Workers. Wrangler ejecuta la vista previa y publica el Worker. Usá `npm run build:cf` para generar `.open-next/worker.js` y `npm run preview` para probarlo localmente. Para publicar desde GitHub, conectá el repositorio a Workers Builds, elegí la raíz y la rama main, configurá `npm run build:cf` como comando de build y `npx opennextjs-cloudflare deploy` como comando de publicación. Para publicar desde una terminal autenticada usá `npm run deploy`.

Mantené el nombre del servicio WORKER_SELF_REFERENCE igual al del Worker. Separá las variables públicas de compilación y los secretos de ejecución por entorno.
