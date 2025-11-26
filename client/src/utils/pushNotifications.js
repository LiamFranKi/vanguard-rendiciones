// Utilidades para manejar notificaciones push

/**
 * Solicitar permiso para notificaciones
 */
export async function solicitarPermisoNotificaciones() {
  if (!('Notification' in window)) {
    console.log('Este navegador no soporta notificaciones');
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission === 'denied') {
    console.log('Permisos de notificación denegados');
    return false;
  }

  const permission = await Notification.requestPermission();
  return permission === 'granted';
}

/**
 * Obtener VAPID public key del servidor
 */
export async function obtenerVAPIDPublicKey() {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch('/api/notificaciones/vapid-public-key', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    const data = await response.json();
    return data.publicKey;
  } catch (error) {
    console.error('Error obteniendo VAPID public key:', error);
    return null;
  }
}

/**
 * Convertir base64 URL a Uint8Array
 */
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Suscribirse a notificaciones push
 */
export async function suscribirseANotificaciones() {
  try {
    // Verificar soporte
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      console.log('Push messaging no está soportado');
      return null;
    }

    // Obtener el service worker registration
    const registration = await navigator.serviceWorker.ready;

    // Solicitar permiso
    const permiso = await solicitarPermisoNotificaciones();
    if (!permiso) {
      return null;
    }

    // Obtener VAPID public key
    const publicKey = await obtenerVAPIDPublicKey();
    if (!publicKey) {
      console.error('No se pudo obtener VAPID public key');
      return null;
    }

    // Suscribirse
    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey)
    });

    // Enviar suscripción al servidor
    const response = await fetch('/api/notificaciones/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify({
        endpoint: subscription.endpoint,
        keys: {
          p256dh: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('p256dh')))),
          auth: btoa(String.fromCharCode(...new Uint8Array(subscription.getKey('auth'))))
        }
      })
    });

    if (!response.ok) {
      throw new Error('Error guardando suscripción');
    }

    console.log('Suscripción a notificaciones push exitosa');
    return subscription;
  } catch (error) {
    console.error('Error suscribiéndose a notificaciones:', error);
    return null;
  }
}

/**
 * Desuscribirse de notificaciones push
 */
export async function desuscribirseDeNotificaciones() {
  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      await subscription.unsubscribe();

      // Notificar al servidor
      await fetch('/api/notificaciones/unsubscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          endpoint: subscription.endpoint
        })
      });

      console.log('Desuscripción exitosa');
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error desuscribiéndose:', error);
    return false;
  }
}

