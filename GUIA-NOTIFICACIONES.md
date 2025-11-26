# 🔔 Guía de Notificaciones Push y Email

## ✅ Sistema Implementado

### 1. **Notificaciones Push (Web Push API)**
- ✅ Suscripción/desuscripción de usuarios
- ✅ Notificaciones cuando se crea una rendición
- ✅ Notificaciones cuando se procesa una rendición
- ✅ Historial de notificaciones en base de datos
- ✅ Service Worker personalizado para recibir notificaciones

### 2. **Notificaciones por Email**
- ✅ Email cuando se crea una rendición (para contador/admin)
- ✅ Email cuando se procesa una rendición (para el usuario)
- ✅ Configuración SMTP para envío de emails

## 🚀 Configuración Requerida

### 1. **Generar VAPID Keys**

Las VAPID keys son necesarias para las notificaciones push. Generarlas con:

```bash
npx web-push generate-vapid-keys
```

Esto generará dos keys:
- **Public Key**: Agrégala a `.env` como `VAPID_PUBLIC_KEY`
- **Private Key**: Agrégala a `.env` como `VAPID_PRIVATE_KEY`

### 2. **Configurar Email (SMTP)**

En el archivo `.env`, agrega la configuración de tu servidor SMTP:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_password_o_app_password
SMTP_FROM=tu_email@gmail.com
```

**Para Gmail:**
1. Ve a tu cuenta de Google
2. Habilita "Verificación en 2 pasos"
3. Genera una "Contraseña de aplicación"
4. Usa esa contraseña en `SMTP_PASS`

**Para otros proveedores:**
- Outlook: `smtp-mail.outlook.com`, puerto 587
- Yahoo: `smtp.mail.yahoo.com`, puerto 587

### 3. **Actualizar .env**

Agrega estas variables al archivo `.env`:

```env
# VAPID Keys
VAPID_PUBLIC_KEY=tu_public_key_aqui
VAPID_PRIVATE_KEY=tu_private_key_aqui
VAPID_EMAIL=mailto:admin@sistema-rendiciones.com

# SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_app_password
SMTP_FROM=tu_email@gmail.com

# URL del Frontend
FRONTEND_URL=http://localhost:3000
```

## 📋 Pasos para Activar

### 1. **Ejecutar Migración de Base de Datos**

```bash
npm run migrate:002
```

Esto creará las tablas:
- `push_subscriptions` - Para guardar suscripciones push
- `notificaciones` - Historial de notificaciones

### 2. **Instalar Dependencias**

```bash
npm install
```

Esto instalará:
- `web-push` - Para notificaciones push
- `nodemailer` - Para envío de emails

### 3. **Configurar Variables de Entorno**

Edita el archivo `.env` con las VAPID keys y configuración SMTP.

### 4. **Reiniciar Servidores**

```bash
npm run kill
npm run dev
```

## 🔔 Flujo de Notificaciones

### **Usuario Normal Crea Rendición:**
1. ✅ Usuario recibe notificación push: "Nueva Rendición Creada"
2. ✅ Contador y Admin reciben:
   - Notificación push: "Nueva Rendición Pendiente"
   - Email con detalles de la rendición

### **Contador Procesa Rendición:**
1. ✅ Usuario dueño recibe:
   - Notificación push: "Rendición Procesada ✅"
   - Email confirmando el procesamiento
2. ✅ Admin recibe notificación push: "Rendición Procesada"

## 📱 Uso en el Frontend

### **Para los Usuarios:**

1. En el Dashboard, verán la sección "Notificaciones Push"
2. Pueden hacer clic en "Activar Notificaciones"
3. El navegador pedirá permiso
4. Si aceptan, recibirán notificaciones automáticamente

### **Permisos del Navegador:**

- **Chrome/Edge**: Permisos en la barra de direcciones
- **Firefox**: Permisos en la barra de direcciones
- **Safari**: Permisos en Preferencias del sitio

## 📧 Tipos de Notificaciones

### **Push Notifications:**
- ⏰ Tiempo real
- 📱 Funciona incluso si la app está cerrada (en PWA instalada)
- ✅ Requiere permiso del navegador

### **Emails:**
- 📨 Siempre se envían (si está configurado SMTP)
- 📋 Incluyen detalles completos y enlaces
- ✅ No requiere permiso adicional

## 🔧 Troubleshooting

### **Las notificaciones push no funcionan:**
1. Verifica que las VAPID keys estén configuradas
2. Verifica que el usuario haya dado permisos
3. Verifica que el service worker esté registrado (revisa consola del navegador)
4. Verifica que HTTPS esté habilitado (requerido para push en producción)

### **Los emails no se envían:**
1. Verifica la configuración SMTP en `.env`
2. Verifica que el email del usuario esté configurado en la BD
3. Revisa los logs del servidor para errores
4. Para Gmail, usa "Contraseña de aplicación", no la contraseña normal

### **Service Worker no se registra:**
1. Verifica que el archivo `client/public/sw.js` exista
2. Limpia la caché del navegador
3. Revisa la consola del navegador para errores

## 📊 Historial de Notificaciones

Las notificaciones se guardan en la tabla `notificaciones`:
- Usuarios pueden ver su historial
- Marcarlas como leídas
- Ver contador de no leídas

**Endpoints disponibles:**
- `GET /api/notificaciones` - Obtener notificaciones del usuario
- `PATCH /api/notificaciones/:id/leer` - Marcar como leída
- `PATCH /api/notificaciones/leer-todas` - Marcar todas como leídas
- `GET /api/notificaciones/contador` - Contador de no leídas

## 🎯 Próximos Pasos (Opcional)

- Agregar componente de notificaciones en el header
- Mostrar contador de notificaciones no leídas
- Permitir configurar preferencias de notificaciones por tipo

¡Todo listo para recibir notificaciones! 🔔

