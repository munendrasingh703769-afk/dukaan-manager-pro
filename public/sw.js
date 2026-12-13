self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || 'VyapaarSetu Alert', {
      body: data.body || 'Aapko naya order ya booking mila hai!',
      icon: '/icon-512.png',
      badge: '/icon-512.png',
      vibrate: [300, 100, 300],
      requireInteraction: true
    })
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/customer/bookings'));
});
