# Operación de la plataforma

Aplicá la migración de plataforma después de fase 6. Configurá el rol `superadmin` en `app_metadata` mediante Auth y renová la sesión. La ruta `/admin` valida el usuario en el servidor y la RPC valida el claim. El selector operativo devuelve las membresías explícitas. Para soporte, usá **Ver como**, con número de caso sin datos personales. Se registra la lectura del calendario con su motivo, usuario y sede. No se crea una sesión en nombre del dueño. El rol de plataforma conserva sus privilegios de base de datos.

## Alta y reservas

1. En **Nuevo alojamiento** indicá nombre, slug único, ubicación, correo del dueño, plan y abono mensual en pesos. Opcionalmente adjuntá un CSV de unidades con encabezado `unit,type,capacity,price`. Las filas del mismo tipo deben coincidir en capacidad y precio. El plazo de 30 días corre desde el alta. Si falla el correo, usá **Reenviar invitación**. Autorizá la URL de redirección de Auth indicada en el README.
2. Para una sede existente como Alma Calma configurá el plan y el titular antes de generar el enlace de suscripción. Las sedes anteriores sin vencimiento siguen operativas hasta la configuración.
3. Antes de importar, prepará un respaldo y verificá una copia en un entorno de prueba. Descargá la plantilla desde **Importar reservas**. Usá UTF-8, coma o punto y coma, una reserva por línea y unidad física existente. Máximo 3000 filas y 2 MB. No se admiten saltos de línea dentro de campos. Los códigos son únicos por sede. Fechas ISO, importes en pesos sin miles y con hasta dos decimales. Estados admitidos en el archivo: pending, confirmed, in_house, completed y cancelled. Ejemplo ficticio:

```csv
code,unit,name,email,phone,check_in,check_out,adults,total,paid,status,channel
DEMO-1,B1,Ejemplo,,,2027-04-01,2027-04-03,2,160000,32000,confirmed,direct
```

La importación usa el total histórico, distribuye los centavos entre las noches y registra lo pagado como seña y pago importado. No envía mensajes de alta retroactivos. Siguen vigentes los recordatorios futuros. Los duplicados, fechas inválidas, unidades desconocidas y conflictos de ocupación activa revierten el lote entero. Conciliá códigos, cantidades y montos con el original. No subas archivos de huéspedes al repositorio.

## Cobranza y monitoreo

- Configurá `PLATFORM_MP_TOKEN` y `PLATFORM_MP_WEBHOOK_SECRET` de la cuenta del operador. Suscribí el webhook de pagos recurrentes de Mercado Pago a `/admin/abono` para el evento `subscription_authorized_payment`. Generá el enlace y compartilo con el dueño. La autorización se realiza en Mercado Pago. Se acredita un mes desde la aprobación verificada en ARS, una vez por pago. No se acredita por el retorno del navegador. Si falla la renovación, la sede aparece vencida, se rechazan escrituras del personal y la página pública conserva siete días de gracia.
- Configurá `PLATFORM_CONTACT` antes de compilar para habilitar el correo comercial y legal. Revisá los textos y datos del responsable antes de publicar. La página de estado se trasladó a `/estado`.
- `SENTRY_DSN` habilita eventos de errores no manejados de solicitudes Next.js. Comprobá la recepción en staging. Se envía la ruta de código, clase y digest, sin cuerpo, cookies ni mensaje crudo. No cubre errores exclusivos del navegador ni funciones externas.

## Restauración verificable

Ejecutá `bash scripts/backup-platform.sh /ruta/cifrada/reservas.dump` en un host aislado con PostgreSQL 17, btree_gist, roles de Supabase y permisos locales para crear bases. Configurá `SOURCE_DB` con una referencia de servicio de libpq al origen y las variables PG del servidor local para la prueba. No uses una URL con contraseña en la línea de comandos. Elegí una ventana sin escrituras. El script crea una base temporal, restaura los esquemas auth, private y public, compara recuentos e importes y genera un archivo de comprobación SHA-256. Descartá la copia si el proceso falla.

Guardá el respaldo con acceso restringido y cifrado. La prueba lógica no incluye objetos binarios de Storage, roles, permisos, secretos ni trabajos cron. Respaldalos por separado y mantené los backups administrados de Supabase. No se programan respaldos en producción desde el repositorio.
