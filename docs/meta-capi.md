# Conversiones de Meta

Configurá `META_CAPI_TOKEN` únicamente como secreto del Worker de Cloudflare. Sin él, el servidor omite los envíos. Para probar desde el Administrador de eventos, configurá temporalmente `META_CAPI_TEST_CODE` en el entorno del servidor y retiralo al terminar. Ninguna variable debe estar en wrangler.jsonc ni en el cliente.

El Pixel y Conversions API comparten el identificador de evento y el conjunto de datos de `NEXT_PUBLIC_META_PIXEL_ID`. Verificá que Meta deduplique por nombre e identificador. El navegador avisa de cada visita a `/api/meta/page-view` y de cada clic en WhatsApp a `/api/meta/event`. Cada ruta admite 60 solicitudes por IP por minuto por instancia del Worker. Al agregar landings, actualizá la lista de lib/meta-marketing.ts.

CompleteRegistration mide la recepción exitosa de la solicitud de prueba. El servidor envía el evento y entrega el mismo UUID al Pixel mediante una cookie que se consume al mostrar el éxito y vence a los cinco minutos. La activación posterior del alojamiento queda fuera de esta métrica.
