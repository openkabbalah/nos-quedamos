# Demos privadas para prospectos

Aplicá las migraciones y desplegá la Edge Function actualizada con `supabase functions deploy payments`. Configurá `NEXT_PUBLIC_APP_URL` sin barra final y `DEMO_PHOTO_HOSTS` con los nombres de host HTTPS autorizados, separados por comas. Por ejemplo, `cdn.ejemplo.com,imagenes.ejemplo.com`. Usá imágenes autorizadas, sin redirecciones, en JPEG, PNG o WebP de hasta 5 MiB cada una.

## Carga

En **Admin → Preparar demo** pegá el JSON de ejemplo y reemplazá los dominios ficticios. Los importes están en centavos de pesos. El servidor importa el logo, la galería y las fotos de los tipos a `property-photos/<id>/` antes de crear la demo. Para probar sin archivos omití logo_url, galería y fotos.

```json
{
  "name": "Posada La Cuesta",
  "slug": "posada-la-cuesta",
  "location": "Agua de Oro, Córdoba",
  "description": "Dos cabañas junto al arroyo.",
  "check_in": "15:00",
  "check_out": "10:00",
  "policies": "Cancelación gratuita hasta siete días antes del ingreso.",
  "pets_policy": "Una mascota por cabaña",
  "max_pets": 1,
  "pet_fee": 0,
  "whatsapp": "5493515550101",
  "color": "#315847",
  "logo_url": "https://cdn.ejemplo.com/logo.png",
  "gallery": ["https://cdn.ejemplo.com/parque.webp"],
  "video": "https://cdn.ejemplo.com/recorrido.mp4",
  "types": [
    {
      "name": "Cabaña junto al río",
      "capacity": 4,
      "beds": "Una cama doble y dos individuales",
      "description": "Galería con parrilla",
      "amenities": ["Wifi", "Cocina"],
      "base_price": 8500000,
      "photos": ["https://cdn.ejemplo.com/cabana.jpg"],
      "units": ["C1", "C2"]
    }
  ]
}
```

También podés usar `select private.create_demo($1::jsonb)` con el rol de servidor en una conexión SQL y pasar el JSON como parámetro. La función devuelve `id` y `demo_token`. Si usás SQL, ejecutá **Importar fotos externas** desde la fila de la demo para reemplazar las URL por las de Storage. El video conserva su enlace original.

## Publicación y vencimiento

Compartí solo la URL de **Copiar enlace**. Quien tenga el token puede ver la demo. Las fotos del bucket público no son confidenciales. La vista permite cotizar y recorrer el formulario sin guardar datos del huésped. El slug devuelve 404 hasta activar.

Al activar, verificá el correo del dueño, el WhatsApp que habilitará las reservas y el adicional opcional. Se invalida el token y se crea la invitación. Si Auth falla, usá **Reenviar invitación**. La prueba de 15 días comienza al activar. Las altas directas y las activaciones de demo comparten diez cupos desde esta migración. Las sedes preexistentes conservan su precio. Los doce meses a $39.000 empiezan al terminar la prueba. El precio regular es $49.000 y Booking/Airbnb suma $29.000 al mes.

El cron de las 06 UTC elimina demos de más de 30 días. El borrado manual intenta limpiar Storage de inmediato. Cada 15 minutos el mantenimiento retoma fotos pendientes y actualiza los abonos fundadores vencidos. Configurá Vault según [Pagos](pagos.md) y agregá `PLATFORM_MP_TOKEN` también a los secretos de la Edge Function para actualizar las suscripciones en Mercado Pago. Verificá los trabajos `demo-expiration` y `demo-maintenance` en pg_cron y los resultados HTTP de pg_net.
