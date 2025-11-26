import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './index.css';
import { registerSW } from 'virtual:pwa-register';

// Registrar Service Worker para PWA y Push Notifications
if ('serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegistered(registration) {
      console.log('Service Worker PWA registrado:', registration);
      
      // Agregar listener para push notifications después de registrar
      if (registration && 'pushManager' in registration) {
        console.log('Push Manager disponible');
      }
    },
    onRegisterError(error) {
      console.error('Error registrando Service Worker PWA:', error);
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

