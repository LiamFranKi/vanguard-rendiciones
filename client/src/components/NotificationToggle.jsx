import React, { useState, useEffect } from 'react';
import { suscribirseANotificaciones, desuscribirseDeNotificaciones } from '../utils/pushNotifications';
import Swal from 'sweetalert2';
import './NotificationToggle.css';

const NotificationToggle = () => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    verificarSuscripcion();
  }, []);

  const verificarSuscripcion = async () => {
    try {
      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      }
    } catch (error) {
      console.error('Error verificando suscripción:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    if (loading || checking) return;

    setChecking(true);
    try {
      if (isSubscribed) {
        // Desactivar
        const result = await Swal.fire({
          title: '¿Desactivar notificaciones?',
          text: 'Ya no recibirás alertas sobre tus rendiciones',
          icon: 'question',
          showCancelButton: true,
          confirmButtonColor: '#ef4444',
          cancelButtonColor: '#6b7280',
          confirmButtonText: 'Sí, desactivar',
          cancelButtonText: 'Cancelar',
          customClass: {
            popup: 'swal2-small'
          }
        });

        if (result.isConfirmed) {
          await desuscribirseDeNotificaciones();
          setIsSubscribed(false);
          Swal.fire({
            icon: 'success',
            title: 'Notificaciones Desactivadas',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            background: '#6b7280',
            color: '#ffffff'
          });
        }
      } else {
        // Activar
        const subscription = await suscribirseANotificaciones();
        if (subscription) {
          setIsSubscribed(true);
          Swal.fire({
            icon: 'success',
            title: 'Notificaciones Activadas',
            text: 'Ahora recibirás alertas sobre tus rendiciones',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            background: '#10b981',
            color: '#ffffff'
          });
        } else {
          Swal.fire({
            icon: 'info',
            title: 'Permisos Requeridos',
            text: 'Debes permitir las notificaciones en tu navegador',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3000
          });
        }
      }
    } catch (error) {
      console.error('Error cambiando estado:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo cambiar el estado de las notificaciones',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 2000,
        background: '#ef4444',
        color: '#ffffff'
      });
    } finally {
      setChecking(false);
      await verificarSuscripcion();
    }
  };

  // Si el navegador no soporta notificaciones, no mostrar nada
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return null;
  }

  if (loading) {
    return (
      <button className="notification-toggle loading" disabled>
        <span className="notification-icon">🔔</span>
      </button>
    );
  }

  return (
    <button
      onClick={handleToggle}
      disabled={checking}
      className={`notification-toggle ${isSubscribed ? 'active' : 'inactive'}`}
      title={isSubscribed ? 'Notificaciones activadas - Click para desactivar' : 'Notificaciones desactivadas - Click para activar'}
    >
      <span className="notification-icon">
        {checking ? '⏳' : isSubscribed ? '🔔' : '🔕'}
      </span>
      <span className="notification-status-text">
        {isSubscribed ? 'On' : 'Off'}
      </span>
    </button>
  );
};

export default NotificationToggle;

