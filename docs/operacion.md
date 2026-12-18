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
