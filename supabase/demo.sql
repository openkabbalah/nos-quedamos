-- Solo para pruebas locales. Datos ficticios, sin medios de pago válidos.
do $$
declare
  p uuid := '10000000-0000-4000-8000-000000000001';
begin
  update public.properties set
    gallery=array['/demo/alma-0.jpg','/demo/alma-1.jpg','/demo/alma-2.jpg','/demo/alma-3.jpg'],
    video_url='/demo/recorrido.mp4', whatsapp='5490000000000',
    bank_details='{"alias":"alma.calma.demo","cbu":"0000000000000000000000"}',
    description='En Agua de Oro, entre los árboles y las Sierras Chicas, Alma Calma es un lugar para bajar el ritmo. Disfrutá de bungalows independientes, galerías privadas y una pileta con vista a las sierras. Cada mañana podés desayunar al aire libre, salir a recorrer los senderos de la zona o quedarte a leer a la sombra. Al atardecer, la galería es el lugar ideal para compartir unos mates.',
    late_checkout='Sujeto a disponibilidad. Consultanos antes de tu salida.',
    breakfast='Desayuno regional opcional.', pets_policy='Hasta 2 mascotas sin cargo.',max_pets=2,
    policies='Cancelá hasta 7 días antes de la llegada para recibir la devolución de la seña. Después de ese plazo, la seña no se reintegra.',
    privacy='Usamos tus datos para gestionar tu estadía y comunicarnos con vos.',
    considerations='Imágenes ilustrativas y datos de prueba. No realices transferencias reales.'
  where id=p;
  update public.unit_types set photos=array['/demo/alma-1.jpg','/demo/alma-2.jpg'],
    description='Galería privada, cocina equipada y vista al jardín.' where property_id=p;
  insert into public.promotions(property_id,kind,percent,conditions,name)
    values(p,'long_stay',10,'{"min_nights":5}','Quedate 5 noches o más y ahorrá un 10%');
  insert into public.extras(property_id,kind,price,name) values
    (p,'night',850000,'Desayuno regional'),(p,'stay',1800000,'Canasta de bienvenida');
  insert into public.coupons(property_id,code,percent,stackable) values(p,'SIERRAS',5,true);
end;
$$;
