# Operación y ventas directas

## Despliegue

Aplicá ambas migraciones con `supabase db push` y actualizá la función con `supabase functions deploy payments`. Conservá la configuración de [pagos y comunicaciones](pagos.md), en especial `APP_URL`, Vault, Resend y pg_cron. La función reemplaza `{app}` en los correos al entregarlos. El resumen se programa los lunes a las 11 UTC (8 en Córdoba), la espera se revisa cada cinco minutos y el calendario se amplía cada enero.

Para publicar un dominio propio, verificá el dominio y agregalo al Worker en Cloudflare con TLS. Configurá en el build `BOOKING_DOMAINS=reservas.ejemplo.com=alma-calma` y separá otros pares con comas. Cada regla se limita al host verificado. El campo de dominio en Ajustes es informativo y por sí solo no habilita el enrutamiento. Para insertar el buscador, copiá desde Mercado Pago y plantillas el script generado para el alojamiento. Envía fechas y cantidad de personas a la página de reservas.

## Prueba operativa

- Creá una experiencia con turno y capacidad desde Ajustes. Verificá en Experiencias que las ventas de `/<slug>/extras` y las de la reserva consuman el mismo cupo. El visitante externo paga al llegar.
- Confirmá una reserva y abrí el enlace del correo. Cargá un DNI por adulto, completá hora, normas y firma. Al enviarlo, el enlace queda inutilizado. Al hacer check-out en la ficha, comprobá el estado sucio desde una sesión de Limpieza.
- Inicio sugiere subir 15% el precio base y aplicar un mínimo de dos noches al feriado de lunes o viernes dentro de los próximos 30 días sin tarifa diaria. Revisá los traslados excepcionales y días turísticos del calendario oficial cada año. Los podés incorporar en holidays con long_weekend activo.
- Probá una cancelación con dos solicitudes de espera compatibles. El primer enlace precarga fechas durante dos horas. La disponibilidad se vuelve a consultar al reservar y no se bloquea por el aviso. Al vencer, se revisa el siguiente pedido para las mismas fechas.
- Configurá la URL de reseñas de Google en Mercado Pago y plantillas. Al día siguiente de la salida se genera un cupón del 10% de un uso por 180 días. De 1 a 3 puntos el comentario llega al dueño. De 4 a 5 se abre el enlace configurado.
- Pedí un presupuesto en la página de extras. El dueño lo completa en Grupos y el contacto recibe el enlace de aceptación. La aceptación registra el acuerdo comercial. El equipo asigna las unidades desde el calendario.
- Conectá el vendedor de prueba y comprá un regalo de $60.000 desde extras con el comprador de prueba. El comprador recibe el enlace privado del PDF tras la acreditación. En el paso de pago de una reserva con seña de $48.000 elegí Voucher e ingresá el código. Verificá la confirmación y el remanente de $12.000. El voucher debe cubrir la seña completa. El saldo queda disponible en el mismo alojamiento.

Los enlaces contienen identificadores privados. No los compartas en capturas ni en registros de soporte. Las pruebas locales simulan las API externas, ejecutan las migraciones y validan la idempotencia de la acreditación y el canje.

## Reprogramación y auditoría

Aplicá `20261223100000_descuento_reprogramar.sql` antes del despliegue. El control previo detiene la migración si encuentra importes fuera de rango, descuentos sin origen o superiores al alojamiento. No corrige reservas históricas automáticamente.

Al mover, acortar o ampliar, el panel conserva las tarifas congeladas y vuelve a evaluar las promociones vigentes y el cupón asociado. Si el cupón deja de aplicar, devuelve su uso. El saldo se calcula con pagos cobrados o aprobados. Revisá el historial para ver cambios de descuento.

En **Administración → Auditoría**, el contador suma problemas, no reservas únicas. Se revisan reservas pendientes, confirmadas, en casa y finalizadas. Los solapamientos se limitan a las que bloquean ocupación. En transferencias o WhatsApp pendientes se admite el saldo previsto tras la seña. Contrastá los avisos con pagos y ajustes manuales antes de corregir datos.

## Sincronización iCal de Airbnb y Booking

Aplicá `20261224100000_ical_detalle.sql` antes de desplegar el panel. Los calendarios ya conectados conservan sus enlaces. Hasta la primera importación exitosa, las fechas anteriores figuran como **No disponible**. Para actualizarlas de inmediato, entrá en **Plan → Airbnb y Booking → Sincronizar ahora**. La tarea automática corre cada 15 minutos y solicita los calendarios que llevan más de 25 minutos sin sincronizar. Cada plataforma lee la exportación con su propia frecuencia.

Tocá una barra del calendario para consultar la unidad, la llegada, la salida, las noches y la última sincronización exitosa en hora argentina. Si la estadía ya empezó, el detalle conserva la llegada original. La barra sigue bloqueando la disponibilidad desde hoy.

- **Airbnb** con ícono de reserva corresponde a `Reserved`. Airbnb no comparte el nombre del huésped por iCal. Cuando el evento los incluye, se muestran los últimos cuatro dígitos del teléfono y un enlace HTTPS a la reserva. Para consultar los datos completos, abrí Airbnb con tu cuenta.
- **Bloqueado · Airbnb** corresponde a `Airbnb (Not available)` o `Not available`.
- **No disponible · Booking** puede corresponder a `CLOSED - Not available`. Ese texto no permite distinguir una reserva de un cierre de disponibilidad. También se indica **No disponible** para eventos sin tipo reconocido.

El detalle es de solo lectura. Corregí las fechas o cancelá en la plataforma de origen. Para desconectar un calendario, el dueño puede ir a **Plan → Airbnb y Booking**, buscar la unidad, tocar la papelera y confirmar. Al desconectarlo desaparecen sus bloqueos importados. Revisá la disponibilidad antes de hacerlo.

La importación no busca información fuera del archivo, no crea fichas de huéspedes ni genera ingresos. La exportación sigue compartiendo fechas ocupadas sin datos de contacto ni enlaces de reservas.
