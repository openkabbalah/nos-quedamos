# App de Nos Quedamos (Android)

App nativa (React Native + Expo) para el dueño del alojamiento. Usa la misma base y las mismas
reglas que la web: la lógica de `../lib` y las funciones de Supabase.

## Cómo está armada

- `src/core`: acceso a datos, sesión, modo de prueba y componentes visuales.
- `src/features/<módulo>`: una carpeta por módulo (hoy, calendario, reservas, clientes,
  limpieza, reportes, resenas, canales, ajustes, mas). Para sumar uno: pantalla en
  `features/`, ruta en `src/app/` y entrada en el menú «Más».

## Probar

    npm install
    npm run typecheck
    npm run web      # vista rápida en el navegador

El APK de prueba lo arma GitHub Actions (`App Android`) en la rama `app-android`.
En el ingreso, «Probar con datos de ejemplo» abre la app sin cuenta y sin guardar nada.

## Pendiente antes de publicar en Google Play

- Avisos al celular (necesita un proyecto de Firebase del dueño).
- Clave de firma propia y ficha de la tienda.
