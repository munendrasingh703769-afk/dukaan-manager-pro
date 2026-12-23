self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "VyapaarSetu par naya update aaya hai!" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "VyapaarSetu Alert", {
      body: data.body || "Aapke liye naya update aaya hai!",
      icon: "/icon-512.png",
      badge: "/icon-512.png",
      vibrate: [300, 100, 300],
      data: { url: data.url || "/" },
      requireInteraction: true,
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(clients.openWindow(targetUrl));
});
