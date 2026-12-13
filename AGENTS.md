# Nos Quedamos — sistema de reservas multialojamiento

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
