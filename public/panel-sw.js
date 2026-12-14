// Service worker del panel. No guarda datos en caché: el panel siempre trae información
// fresca (reservas y pagos) y los datos de huéspedes no quedan en el dispositivo.
// Existe para que el panel se pueda instalar y para las notificaciones push.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()))

// Sin conexión, la navegación muestra un aviso simple en lugar de la pantalla del navegador.
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sin conexión</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px;color:#222"><div><h1 style="font-size:22px">Sin conexión</h1><p>Revisá tu internet y volvé a intentar.</p><button onclick="location.reload()" style="margin-top:12px;padding:10px 18px;border-radius:999px;border:0;background:#22D3EE;color:#05333D;font-weight:600">Reintentar</button></div>',
          { headers: { "content-type": "text/html; charset=utf-8" } },
        ),
    ),
  )
})

// Avisos del panel: nueva reserva, seña pagada, comprobante para verificar, reseña nueva.
self.addEventListener("push", (event) => {
  let data = {}
  try {
    data = event.data ? event.data.json() : {}
  } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title || "Nos Quedamos", {
      body: data.body || "Tenés novedades en tu panel.",
      icon: "/icons/panel-192.png",
      badge: "/icons/panel-192.png",
      tag: data.tag,
      data: { url: data.url || "/panel" },
    }),
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url || "/panel", self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.location.origin + "/panel"))
      if (open) return open.navigate(url).then((c) => (c || open).focus())
      return self.clients.openWindow(url)
    }),
  )
})
