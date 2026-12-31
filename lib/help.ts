// Explicaciones del panel: título, qué es y para qué sirve, y un ejemplo.
export type HelpText = [title: string, text: string, example?: string]

export const help: Record<string, HelpText> = {
  "properties.slug": [
    "Enlace público",
    "El final de la dirección de tu página de reservas. Va sin espacios ni acentos. Si lo cambiás, el enlace que ya compartiste deja de funcionar.",
    "Con cabanas-del-rio tu página es nosquedamos.com.ar/cabanas-del-rio",
  ],
  "properties.platform_markup": [
    "Diferencia con Booking o Airbnb",
    "Cuánto más caro publicás en esas plataformas. Sirve para mostrarle al huésped cuánto ahorra reservando directo. Dejalo vacío si no querés compararlo.",
    "Acá $ 100.000 y en Booking $ 115.000: poné 15",
  ],
  "properties.directory_opt_in": [
    "Aparecer en el listado",
    "Muestra tu alojamiento en el directorio gratuito de Nos Quedamos, donde buscan viajeros.",
    "Activado, te encuentran en nosquedamos.com.ar/alojamientos",
  ],
  "properties.check_in": ["Ingreso", "Desde qué hora puede entrar el huésped.", "14:00"],
  "properties.check_out": [
    "Salida",
    "Hasta qué hora tiene que dejar el lugar el día que se va.",
    "10:00",
  ],
  "properties.late_checkout": [
    "Salida tardía",
    "Si permitís irse más tarde, contá cómo y cuánto cuesta.",
    "Hasta las 18 h con un recargo del 50% de la noche",
  ],
  "properties.considerations": [
    "Consideraciones",
    "Cosas que el huésped tiene que saber antes de reservar.",
    "El último kilómetro es de tierra. No se permiten fiestas.",
  ],
  "properties.policies": [
    "Políticas de cancelación",
    "Qué pasa con la seña si el huésped cancela. Escribilo claro para evitar discusiones.",
    "Devolvemos la seña si avisás 15 días antes",
  ],
  "properties.privacy": [
    "Privacidad",
    "Cómo cuidás los datos que te deja el huésped.",
    "Usamos tus datos solo para gestionar la reserva",
  ],
  "properties.min_advance_days": [
    "Anticipación mínima",
    "Con cuántos días de antelación se puede reservar por la web.",
    "0 permite reservar para hoy. 2 pide reservar dos días antes",
  ],
  "properties.max_pets": [
    "Máximo de mascotas",
    "Cuántas mascotas aceptás por reserva. Con 0 no se admiten.",
    "2",
  ],
  "properties.pet_fee": [
    "Cargo por mascota",
    "Lo que cobrás de más por cada mascota. Con 0 no se cobra.",
    "$ 8.000",
  ],
  "properties.pet_per_night": [
    "Cargo por noche",
    "Activado, el cargo por mascota se multiplica por las noches. Desactivado, se cobra una sola vez.",
    "$ 8.000 por 3 noches: $ 24.000 activado, $ 8.000 desactivado",
  ],
  "unit_types.name": [
    "Nombre del tipo",
    "Un grupo de unidades iguales, con el mismo precio y capacidad. Después cargás cada unidad en la pestaña Unidades.",
    "Bungalow para 4",
  ],
  "unit_types.beds": [
    "Camas",
    "Cómo se duerme. Ayuda al huésped a decidir.",
    "1 cama doble y 2 individuales",
  ],
  "unit_types.amenities": [
    "Servicios",
    "Lo que incluye, uno por renglón.",
    "Wifi / Parrilla / Ropa de cama",
  ],
  "unit_types.base_price": [
    "Precio base",
    "Lo que vale una noche normal. Se usa cuando ese día no tiene temporada ni tarifa especial.",
    "$ 90.000",
  ],
  "unit_types.weekend_price": [
    "Viernes y sábados",
    "Precio de esas dos noches. Vacío: se cobra el precio base.",
    "Base $ 90.000 y fin de semana $ 110.000",
  ],
  "unit_types.included_guests": [
    "Personas incluidas",
    "Hasta cuántas personas cubre el precio. Desde la siguiente se cobra un adicional.",
    "Capacidad 4 e incluidas 2: la tercera y cuarta pagan aparte",
  ],
  "unit_types.extra_guest_price": [
    "Persona adicional",
    "Lo que se suma por noche por cada persona que supera las incluidas.",
    "$ 15.000. Con 4 personas e incluidas 2, son $ 30.000 más por noche",
  ],
  "unit_types.price_tiers": [
    "Precios por tramo",
    "Si el precio cambia según cuántas personas van. Un renglón por tramo: personas, dos puntos y el precio por noche.",
    "2: 65000 (hasta 2 personas) y debajo 4: 90000",
  ],
  "units.name": [
    "Nombre de la unidad",
    "Cómo identificás cada cabaña o habitación. Cada una tiene su fila en el calendario.",
    "B1, Cabaña Azul, Habitación 3",
  ],
  "units.unit_type_id": [
    "Tipo de unidad",
    "A qué grupo pertenece. De ahí toma precio y capacidad.",
    "B1 es un Bungalow para 4",
  ],
  "units.sort_order": [
    "Orden",
    "En qué posición aparece en el calendario. Los números más chicos van arriba.",
    "1, 2, 3",
  ],
  "seasons.name": ["Temporada", "Un período con su propio precio.", "Verano, Semana Santa"],
  "seasons.price": [
    "Precio de temporada",
    "Precio por noche durante esas fechas. Reemplaza al precio base.",
    "Base $ 90.000, enero $ 130.000",
  ],
  "seasons.min_nights": [
    "Mínimo de noches",
    "La estadía más corta que aceptás en esas fechas por la web.",
    "3: no se puede reservar solo una o dos noches",
  ],
  "seasons.arrival_days": [
    "Llegadas permitidas",
    "Qué días se puede ingresar en esa temporada. Si no marcás ninguno, se puede cualquier día.",
    "En enero, solo llegadas los sábados",
  ],
  "rates.unit_type_id": ["Tipo de unidad", "A qué tipo le cambiás el precio en esas fechas."],
  "rates.price": [
    "Precio",
    "Precio por noche para los días elegidos. Le gana a la temporada y al precio base.",
    "Un feriado suelto a $ 140.000",
  ],
  "rates.min_nights": [
    "Mínimo de noches",
    "La estadía más corta para esos días.",
    "Fin de semana largo: 2",
  ],
  "rates.closed": [
    "Cerrar a la venta",
    "Esos días no se pueden reservar por la web.",
    "Cerrás una semana para pintar",
  ],
  "rates.closed_arrival": [
    "Cerrar a la llegada",
    "Nadie puede ingresar ese día, pero sí estar alojado si llegó antes.",
    "Sin ingresos el 25 de diciembre",
  ],
  "rates.closed_departure": [
    "Cerrar a la salida",
    "Nadie puede irse ese día.",
    "Sin salidas el 1 de enero",
  ],
  "rates.reset": [
    "Quitar excepciones",
    "Borra los precios y cierres especiales de ese rango. Vuelve a valer la temporada o el precio base.",
  ],
  "holidays.long_weekend": [
    "Fin de semana largo",
    "Marcalo y el panel te sugiere revisar el precio de esos días.",
  ],
  "promotions.name": [
    "Nombre",
    "Lo ve el huésped junto al descuento.",
    "Quedate 5 noches y ahorrá",
  ],
  "promotions.kind": [
    "Condición",
    "Cuándo se aplica el descuento. Estadía larga: por cantidad de noches. Anticipación: si reserva con tiempo. Último momento: si reserva sobre la fecha. Días de semana: solo ciertas noches.",
    "Anticipación 30 días con 10%",
  ],
  "promotions.min_nights": [
    "Desde cuántas noches",
    "Noches necesarias para el descuento.",
    "5",
  ],
  "promotions.min_days": [
    "Anticipación mínima",
    "Con cuántos días de antelación tiene que reservar.",
    "30",
  ],
  "promotions.max_days": [
    "Hasta cuántos días antes",
    "El descuento vale si faltan estos días o menos para llegar.",
    "3",
  ],
  "promotions.days": [
    "Noches incluidas",
    "Todas las noches de la estadía tienen que caer en estos días.",
    "Lunes a jueves",
  ],
  "promotions.percent": [
    "Descuento en porcentaje",
    "Completá este o el monto fijo, no los dos.",
    "10% sobre $ 270.000 descuenta $ 27.000",
  ],
  "promotions.amount": [
    "Descuento en pesos",
    "Un monto fijo que se resta del total. Usalo en lugar del porcentaje.",
    "$ 20.000",
  ],
  "coupons.code": [
    "Código o prefijo",
    "La palabra que escribe el huésped para obtener el descuento. Si generás varios, es el comienzo de todos.",
    "VERANO10",
  ],
  "coupons.batch": [
    "Cantidad",
    "Cuántos códigos distintos crear de una vez.",
    "1 para publicar en redes. 50 para repartir uno a cada huésped",
  ],
  "coupons.percent": ["Descuento en porcentaje", "Completá este o el monto fijo.", "10"],
  "coupons.amount": ["Descuento en pesos", "Monto fijo que se resta.", "$ 15.000"],
  "coupons.valid_from": ["Reservar desde", "Primer día en que se puede usar el código."],
  "coupons.valid_until": ["Reservar hasta", "Último día en que se puede usar el código."],
  "coupons.travel_from": [
    "Viajar desde",
    "La estadía tiene que empezar en esta fecha o después.",
  ],
  "coupons.travel_until": [
    "Última noche",
    "La estadía no puede tener noches posteriores a esta fecha.",
  ],
  "coupons.max_uses": [
    "Usos máximos",
    "Cuántas reservas en total pueden usarlo. Vacío: sin límite.",
    "20",
  ],
  "coupons.max_per_guest": [
    "Usos por huésped",
    "Cuántas veces puede usarlo una persona.",
    "1",
  ],
  "coupons.minimum_amount": [
    "Compra mínima",
    "Desde qué total de alojamiento se puede usar.",
    "$ 150.000",
  ],
  "coupons.unit_type_ids": [
    "Tipos válidos",
    "En qué unidades sirve. Si no marcás ninguno, en todas.",
  ],
  "coupons.stackable": [
    "Acumular con promoción",
    "Activado, se suma a la promoción. Desactivado, se aplica solo el mayor de los dos.",
  ],
  "extras.name": [
    "Extra",
    "Algo que el huésped puede sumar a su reserva.",
    "Desayuno, leña, cabalgata",
  ],
  "extras.kind": [
    "Cobrar por",
    "Cómo se calcula. Estadía: una vez. Noche: por cada noche. Persona: por cada una. Turno: tiene día, hora y cupo.",
    "Desayuno por persona. Leña por estadía",
  ],
  "extras.price": ["Precio", "Lo que cuesta cada unidad de ese extra.", "$ 6.000"],
  "extras.capacity": ["Cupo", "Cuántos hay disponibles. Vacío: sin límite.", "4 bicicletas"],
  "extra_slots.extra_id": ["Experiencia", "A qué extra por turno pertenece este horario."],
  "extra_slots.starts_at": [
    "Fecha y hora",
    "Cuándo empieza, en hora de Argentina.",
    "Sábado 10:00",
  ],
  "extra_slots.capacity": ["Cupo", "Cuántas personas entran en ese turno.", "8"],
  "payment.deposit_percent": [
    "Seña",
    "La parte que el huésped paga para asegurar la reserva. El resto lo cobrás cuando llega.",
    "Total $ 270.000 y seña 30%: paga $ 81.000 ahora",
  ],
  "payment.hold_minutes": [
    "Bloqueo en minutos",
    "Cuánto tiempo le guardás las fechas mientras paga. Si no paga, se liberan solas.",
    "15",
  ],
  "payment.transfer": [
    "Transferencia",
    "El huésped te transfiere la seña y vos la verificás en la reserva.",
  ],
  "payment.alias": ["Alias", "El alias de la cuenta donde recibís la seña.", "cabanas.rio"],
  "payment.cbu": ["CBU", "Los 22 números de tu cuenta. Alcanza con el alias o el CBU."],
  "payment.wa": ["WhatsApp", "El huésped coordina el pago con vos por chat."],
  "payment.whatsapp": [
    "Tu WhatsApp",
    "Con código de país y característica. Ahí te escriben los huéspedes.",
    "5493534123456",
  ],
  "payment.mp_account": [
    "Mercado Pago",
    "El correo de tu cuenta, solo como referencia. Para cobrar tenés que conectarla desde «Mercado Pago y plantillas».",
  ],
  "message_templates.event": [
    "Evento",
    "Un nombre para reconocer el mensaje cuando lo elegís en una reserva.",
    "Cómo llegar",
  ],
  "message_templates.channel": ["Canal", "Si es para WhatsApp o para correo."],
  "message_templates.body": [
    "Plantilla",
    "El texto del mensaje. Las palabras entre llaves se completan solas con los datos de cada reserva.",
    "Hola {nombre}, te esperamos el {fecha_ingreso}",
  ],
  "team_invites.email": [
    "Correo",
    "A quién querés sumar. Le llega una invitación para crear su acceso.",
  ],
  "team_invites.role": [
    "Rol",
    "Qué puede hacer. Dueño: todo. Recepción: reservas y calendario. Limpieza: solo el estado de las unidades.",
  ],
  "integration.custom_domain": [
    "Dominio propio",
    "Si tenés tu propia dirección web y querés usarla. Te ayudamos a configurarla.",
    "reservas.cabanasdelrio.com.ar",
  ],
  "integration.show_groups": [
    "Pedidos de grupos",
    "Permite que un grupo grande te pida presupuesto desde tu página. Lo ves en Grupos.",
  ],
  "integration.show_waitlist": [
    "Lista de espera",
    "Si no hay lugar, el huésped deja sus datos para que le avises.",
  ],

  "booking.unit": ["Unidad", "Qué cabaña o habitación se ocupa."],
  "booking.type": [
    "Reserva o bloqueo",
    "Reserva: tiene huésped y precio. Bloqueo: solo cierra las fechas.",
    "Bloqueo para pintar o para uso propio",
  ],
  "booking.guests": ["Huéspedes", "Adultos y niños cuentan para la capacidad. Los bebés no."],
  "booking.channel": [
    "Canal",
    "Por dónde llegó la reserva. Sirve para ver de dónde vienen tus ventas.",
    "Directa si te escribió por WhatsApp",
  ],
  "booking.client": [
    "Buscar cliente",
    "Si ya se alojó, elegilo y no cargás sus datos de nuevo.",
  ],
  "booking.notes": ["Notas internas", "Solo las ve tu equipo.", "Llega tarde, a las 22 h"],
  "booking.price": [
    "Precio por noche",
    "Cambia el precio solo de las fechas que elijas.",
    "Un sábado suelto a $ 120.000",
  ],
  "booking.min": [
    "Estadía mínima",
    "Cuántas noches como mínimo se pueden reservar en esas fechas.",
    "2",
  ],
  "booking.template": [
    "Plantilla de WhatsApp",
    "Elegí un mensaje ya armado, revisalo y se abre WhatsApp listo para enviar.",
  ],
  "booking.balance": [
    "Editar saldo",
    "Lo que falta cobrar. Cambialo si hiciste un descuento o cobraste algo aparte.",
  ],
  "booking.payment": [
    "Registrar pago",
    "Anotá la plata que recibiste. Se resta del saldo.",
    "$ 50.000 en efectivo al llegar",
  ],
  "booking.checkin": [
    "Check-in online",
    "Lo que el huésped completa antes de llegar: normas, hora de llegada y patente.",
  ],
  "design.color": [
    "Color de marca",
    "El color de los botones de tu página.",
    "El verde de tu logo",
  ],
  "design.background": ["Fondo del sitio", "El color de fondo de tu página de reservas."],
  "design.logo": ["Logo", "La imagen que identifica tu alojamiento. Mejor sin fondo."],
  "metric.Ocupación": [
    "Ocupación",
    "Qué parte de las noches disponibles se vendió.",
    "4 unidades en 30 días son 120 noches. Si vendiste 60, es 50%",
  ],
  "metric.Noches vendidas": [
    "Noches vendidas",
    "La suma de noches reservadas de todas las unidades.",
  ],
  "metric.Ingresos": ["Ingresos", "Lo vendido en el período, incluidos los extras."],
  "metric.ADR": [
    "ADR: tarifa promedio",
    "Cuánto cobraste en promedio por cada noche vendida.",
    "$ 600.000 en 6 noches: $ 100.000",
  ],
  "metric.RevPAR": [
    "RevPAR: ingreso por unidad",
    "Ingreso promedio por cada noche disponible, se haya vendido o no. Junta precio y ocupación.",
    "Tarifa $ 100.000 con 50% de ocupación: $ 50.000",
  ],
  "metric.Anticipación": [
    "Anticipación",
    "Con cuántos días de antelación reservan, en promedio.",
    "Si es baja, una oferta de último momento puede ayudarte",
  ],
  "metric.Estadía promedio": ["Estadía promedio", "Cuántas noches se queda cada reserva."],
  "metric.Reservas": ["Reservas", "Cantidad de reservas del período."],
  "report.payment": [
    "Pago",
    "Completo: no debe nada. Parcial: pagó una parte, como la seña. Sin pago: todavía no pagó.",
  ],
  "report.alerts": [
    "Alertas",
    "Lo que necesita tu atención: transferencias para verificar, check-ins sin completar y fechas especiales.",
  ],
  "offers.price": [
    "Precio normal",
    "Lo que cobrás habitualmente por noche. Sobre ese valor se calcula el descuento.",
    "$ 90.000",
  ],
  "offers.discount": [
    "Descuento",
    "Cuánto bajás el precio en esas fechas. Cuanto mayor, más llama la atención.",
    "20% sobre $ 90.000: queda en $ 72.000",
  ],
  "cleaning.status": [
    "Estado de la unidad",
    "Lista: se puede entregar. Sucia: falta limpiar. En limpieza: se está haciendo. Fuera de servicio: no se puede reservar.",
    "Al hacer el check-out queda Sucia sola",
  ],
  "mp.connect": [
    "Mercado Pago",
    "Conectá tu cuenta para que la seña se cobre online y la reserva se confirme sola. El dinero va directo a vos.",
  ],
  "mp.review": [
    "Reseñas en Google",
    "El enlace donde tus huéspedes dejan su opinión en Google.",
    "Lo copiás desde tu perfil de Google, en «Pedir reseñas»",
  ],
  "mp.search": [
    "Buscador en tu web",
    "Un código para que tu propia web muestre la búsqueda de fechas. Pasáselo a quien mantiene tu sitio.",
  ],
  "plan.sync": [
    "Airbnb y Booking",
    "Conecta los calendarios para que una reserva en un lado bloquee las fechas en los demás.",
    "Se reserva en Airbnb y acá esos días quedan ocupados",
  ],
  "reviews.google": [
    "Google",
    "Vinculá tu perfil para mostrar en tu página las reseñas que ya tenés en Google.",
  ],
}

export const pages: Record<string, string> = {
  Inicio: "Lo de hoy: quién llega, quién se va y qué te falta revisar.",
  Calendario: "Tocá un día libre para cargar, o una reserva para ver el detalle.",
  Reservas:
    "Todas tus reservas. Usá los filtros para encontrar una y tocala para cobrar, mover o cancelar.",
  Métricas: "Cómo te está yendo en el período que elijas: ingresos, ocupación y canales.",
  Clientes: "Quienes se alojaron o reservaron. Buscalos para ver sus datos y estadías.",
  Limpieza:
    "El estado de cada unidad. Cambialo al terminar de limpiar para saber cuál está lista.",
  Experiencias:
    "Las actividades con horario que vendés y quién se anotó. Los turnos se crean en Ajustes.",
  Grupos: "Pedidos de presupuesto de grupos y reservas con más de una unidad.",
  Reseñas: "Lo que opinan tus huéspedes. Podés responder cada comentario.",
  Ofertas:
    "Para llenar fechas libres con descuento. La oferta se ve en tu página de reservas y en Fechas Libres.",
  Fotos: "Las fotos de tu página. La primera es la portada: elegí la mejor.",
  Ubicación: "Dónde queda tu alojamiento. Sirve para el mapa y para que te encuentren.",
  Diseño: "Cómo se ve tu página de reservas: logo, colores y plantilla.",
  Plan: "Tu suscripción y lo que se conecta con ella: Airbnb, Booking y cobro con tarjeta.",
  Ajustes:
    "La configuración de tu alojamiento. Empezá por Alojamiento, Tipos, Unidades y Cobros.",
  Ayuda: "La guía para aprender a usar el sistema.",
}

// Qué se hace en cada pestaña de Ajustes y qué mostrar cuando está vacía.
export const tabs: Record<string, [intro: string, empty?: string]> = {
  properties: ["Los datos generales de tu alojamiento, los que ve el huésped."],
  unit_types: [
    "Tus clases de alojamiento, con capacidad y precio.",
    "Empezá por acá: tocá Agregar y cargá tu primer tipo, por ejemplo «Cabaña para 4».",
  ],
  units: [
    "Cada cabaña o habitación que alquilás.",
    "Tocá Agregar y cargá una por cada cabaña o habitación.",
  ],
  seasons: [
    "Precios distintos para épocas del año.",
    "Si cobrás distinto en verano o en feriados, agregá una temporada. Si no, rige el precio base.",
  ],
  rates: ["Para cambiar el precio o cerrar días puntuales."],
  holidays: [
    "Fechas especiales para no olvidarte de ajustar el precio.",
    "Agregá los feriados que más demanda te traen.",
  ],
  promotions: [
    "Descuentos que se aplican solos cuando se cumple una condición.",
    "Probá con un descuento por estadía larga: por ejemplo 10% desde 5 noches.",
  ],
  coupons: [
    "Códigos de descuento que vos le das a quien quieras.",
    "Creá un código para tus huéspedes que vuelven, por ejemplo VOLVE10.",
  ],
  extras: [
    "Lo que podés vender además del alojamiento.",
    "¿Ofrecés desayuno, leña o paseos? Agregalos para que se sumen al reservar.",
  ],
  extra_slots: [
    "Días y horarios de las actividades por turno.",
    "Primero creá en Extras uno que se cobre por turno, y después sumale horarios.",
  ],
  payment: ["Cómo te paga la seña el huésped."],
  message_templates: [
    "Mensajes listos para no escribir lo mismo cada vez.",
    "Armá uno con la dirección y cómo llegar.",
  ],
  team_invites: [
    "Quiénes entran al panel y qué pueden hacer.",
    "Invitá a quien te ayude con las reservas o la limpieza.",
  ],
  integration: ["Para sumar el sistema a tu propia web."],
}
