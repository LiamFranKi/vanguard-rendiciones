import React, { useState, useEffect } from 'react';
import { suscribirseANotificaciones, desuscribirseDeNotificaciones } from '../utils/pushNotifications';
import Swal from 'sweetalert2';
import './NotificationSettings.css';

const NotificationSettings = () => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    verificarSuscripcion();
  }, []);

  const verificarSuscripcion = async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      setIsSubscribed(!!subscription);
    } catch (error) {
      console.error('Error verificando suscripción:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    setChecking(true);
    try {
      const subscription = await suscribirseANotificaciones();
      
      if (subscription) {
        setIsSubscribed(true);
        Swal.fire({
          icon: 'success',
          title: 'Notificaciones Activadas',
          text: 'Ahora recibirás notificaciones sobre tus rendiciones',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#10b981',
          color: '#ffffff'
        });
      } else {
        Swal.fire({
          icon: 'info',
          title: 'Permisos Requeridos',
          text: 'Debes permitir las notificaciones en tu navegador para recibir alertas',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 4000
        });
      }
    } catch (error) {
      console.error('Error suscribiéndose:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo activar las notificaciones. Intenta nuevamente.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
    } finally {
      setChecking(false);
      await verificarSuscripcion();
    }
  };

  const handleUnsubscribe = async () => {
    setChecking(true);
    try {
      const result = await Swal.fire({
        title: '¿Desactivar notificaciones?',
        text: 'Ya no recibirás alertas sobre tus rendiciones',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#ef4444',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, desactivar',
        cancelButtonText: 'Cancelar'
      });

      if (result.isConfirmed) {
        await desuscribirseDeNotificaciones();
        setIsSubscribed(false);
        Swal.fire({
          icon: 'success',
          title: 'Notificaciones Desactivadas',
          text: 'Ya no recibirás notificaciones push',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#6b7280',
          color: '#ffffff'
        });
      }
    } catch (error) {
      console.error('Error desuscribiéndose:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo desactivar las notificaciones',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
    } finally {
      setChecking(false);
      await verificarSuscripcion();
    }
  };

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return (
      <div className="notification-settings">
        <div className="notification-info">
          <p>⚠️ Tu navegador no soporta notificaciones push</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="notification-settings">
        <div className="notification-info">
          <p>Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="notification-settings">
      <div className="notification-header">
        <h3>🔔 Notificaciones Push</h3>
        <p>Recibe alertas en tiempo real sobre tus rendiciones</p>
      </div>
      
      <div className="notification-status">
        <span className={`status-indicator ${isSubscribed ? 'active' : 'inactive'}`}>
          {isSubscribed ? '✅ Activadas' : '❌ Desactivadas'}
        </span>
      </div>

      <div className="notification-actions">
        {isSubscribed ? (
          <button
            onClick={handleUnsubscribe}
            disabled={checking}
            className="btn-notification btn-unsubscribe"
          >
            {checking ? 'Procesando...' : 'Desactivar Notificaciones'}
          </button>
        ) : (
          <button
            onClick={handleSubscribe}
            disabled={checking}
            className="btn-notification btn-subscribe"
          >
            {checking ? 'Procesando...' : 'Activar Notificaciones'}
          </button>
        )}
      </div>

      <div className="notification-info">
        <p className="info-text">
          {isSubscribed 
            ? 'Recibirás notificaciones cuando: tus rendiciones sean procesadas, haya nuevas rendiciones pendientes (si eres contador/admin)'
            : 'Activa las notificaciones para recibir alertas sobre cambios en tus rendiciones'}
        </p>
      </div>
    </div>
  );
};

export default NotificationSettings;

