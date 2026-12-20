/* Notificaciones push del Coro Vive y Canta (se carga dentro del service worker). */
self.addEventListener("push", (event) => {
  let datos = {}
  try {
    datos = event.data ? event.data.json() : {}
  } catch {
    datos = { title: "Coro Vive y Canta", body: event.data ? event.data.text() : "" }
  }
  const titulo = datos.title || "Coro Vive y Canta"
  event.waitUntil(
    self.registration.showNotification(titulo, {
      body: datos.body || "",
      icon: "/icon-192.png",
      badge: "/favicon.png",
      tag: datos.tag || undefined,
      renotify: Boolean(datos.tag),
      vibrate: [80, 40, 80],
      timestamp: Date.now(),
      data: { url: datos.url || "/dashboard" },
    })
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const destino = new URL(event.notification.data?.url || "/dashboard", self.location.origin).href
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((ventanas) => {
      for (const v of ventanas) {
        if (v.url.startsWith(self.location.origin) && "focus" in v) {
          v.navigate?.(destino)
          return v.focus()
        }
      }
      return self.clients.openWindow(destino)
    })
  )
})
