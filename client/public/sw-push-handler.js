// Handler para push notifications - se inyectará en el service worker generado por Vite PWA
// Este código se agregará al service worker principal

// Escuchar mensajes push
self.addEventListener('push', (event) => {
  console.log('Push notification recibida:', event);

  let notificationData = {
    title: 'Sistema de Rendiciones',
    body: 'Tienes una nueva notificación',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'default',
    data: {}
  };

  if (event.data) {
    try {
      const data = event.data.json();
      notificationData = {
        ...notificationData,
        ...data
      };
    } catch (e) {
      notificationData.body = event.data.text() || notificationData.body;
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon || '/pwa-192x192.png',
      badge: notificationData.badge || '/pwa-192x192.png',
      tag: notificationData.tag || 'default',
      data: notificationData.data || {},
      requireInteraction: false,
      vibrate: [200, 100, 200],
      actions: notificationData.data?.url ? [
        {
          action: 'open',
          title: 'Abrir',
          icon: '/pwa-192x192.png'
        },
        {
          action: 'close',
          title: 'Cerrar'
        }
      ] : []
    })
  );
});

// Manejar clic en notificación
self.addEventListener('notificationclick', (event) => {
  console.log('Notificación clickeada:', event);

  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const urlToOpen = event.notification.data?.url || '/';
  
  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then((clientList) => {
      // Si hay una ventana abierta, enfocarla
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        const clientUrl = new URL(client.url);
        const urlToOpenObj = new URL(urlToOpen, self.location.origin);
        
        if (clientUrl.pathname === urlToOpenObj.pathname && 'focus' in client) {
          return client.focus();
        }
      }
      // Si no hay ventana abierta, abrir una nueva
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Manejar notificación cerrada
self.addEventListener('notificationclose', (event) => {
  console.log('Notificación cerrada:', event);
});

