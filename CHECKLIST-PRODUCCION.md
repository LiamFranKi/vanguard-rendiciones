# ✅ Checklist para Producción - Sistema de Rendiciones

## 🔐 Configuración de Seguridad

- [ ] **JWT_SECRET** - Cambiar a un valor seguro y único para producción
- [ ] **VAPID Keys** - Generar nuevas keys para producción (`npm run generate-vapid`)
- [ ] **Base de Datos** - Usar credenciales seguras diferentes a desarrollo
- [ ] **Variables de Entorno** - Verificar que `.env` no esté en Git (debe estar en `.gitignore`)

## 🌐 Configuración de URLs

- [ ] **FRONTEND_URL** - Cambiar de `http://localhost:3000` a tu dominio real (ej: `https://rendiciones.tudominio.com`)
- [ ] **Dominio** - Configurar DNS para apuntar a tu servidor
- [ ] **SSL/HTTPS** - Configurar certificado SSL (Let's Encrypt recomendado)

## 📧 Configuración de Email

- [ ] **SMTP_HOST** - Configurar servidor SMTP (Gmail, Outlook, etc.)
- [ ] **SMTP_USER** - Email del remitente
- [ ] **SMTP_PASS** - Contraseña o App Password (Gmail requiere App Password)
- [ ] **SMTP_FROM** - Email del remitente (puede ser igual a SMTP_USER)
- [ ] **Probar envío** - Verificar que los emails se envíen correctamente

## 🔔 Configuración de Notificaciones Push

- [ ] **VAPID_PUBLIC_KEY** - Configurada en `.env`
- [ ] **VAPID_PRIVATE_KEY** - Configurada en `.env`
- [ ] **VAPID_EMAIL** - Configurada (formato: `mailto:email@dominio.com`)
- [ ] **HTTPS** - Las push notifications solo funcionan en HTTPS (o localhost)
- [ ] **Probar notificaciones** - Verificar que se reciban correctamente

## 🗄️ Base de Datos

- [ ] **PostgreSQL** - Instalado y corriendo
- [ ] **Base de datos creada** - Ejecutar migraciones
- [ ] **Migraciones ejecutadas**:
  - [ ] `npm run migrate:001` (Rol contador y estado de rendiciones)
  - [ ] `npm run migrate:002` (Push subscriptions)
  - [ ] `npm run migrate:003` (Tipo de documento 'libre')
- [ ] **Usuario administrador creado** - Ejecutar `npm run seed`
- [ ] **Backup** - Configurar respaldos automáticos de la base de datos

## 🏗️ Construcción del Frontend

- [ ] **Dependencias instaladas** - `npm install` en `client/`
- [ ] **Build de producción** - `npm run build` en `client/`
- [ ] **Verificar dist/** - Carpeta `client/dist` debe existir con archivos

## 🚀 Servidor y Procesos

- [ ] **Node.js 18+** - Instalado en el servidor
- [ ] **PM2** - Instalado globalmente (`npm install -g pm2`)
- [ ] **PM2 configurado** - `ecosystem.config.js` creado
- [ ] **Aplicación corriendo** - `pm2 start ecosystem.config.js`
- [ ] **PM2 guardado** - `pm2 save` (para iniciar después de reiniciar)
- [ ] **PM2 startup** - `pm2 startup` (configurar inicio automático)

## 🌐 Nginx (Proxy Reverso)

- [ ] **Nginx instalado** - `apt install nginx`
- [ ] **Configuración creada** - Archivo en `/etc/nginx/sites-available/`
- [ ] **Sitio habilitado** - Symlink en `/etc/nginx/sites-enabled/`
- [ ] **Nginx testeado** - `nginx -t` sin errores
- [ ] **Nginx corriendo** - `systemctl status nginx`

## 📁 Permisos y Carpetas

- [ ] **Carpeta uploads/** - Creada con permisos correctos
- [ ] **Carpeta uploads/firmas/** - Creada
- [ ] **Carpeta uploads/documentos/** - Creada
- [ ] **Permisos** - `chmod -R 755 uploads/`
- [ ] **Propietario** - `chown -R www-data:www-data uploads/` (ajustar según tu configuración)
- [ ] **Carpeta logs/** - Creada para PM2

## 🔒 SSL/HTTPS

- [ ] **Certbot instalado** - `apt install certbot python3-certbot-nginx`
- [ ] **Certificado obtenido** - `certbot --nginx -d tudominio.com`
- [ ] **Renovación automática** - Verificar con `certbot renew --dry-run`
- [ ] **HTTP redirigido a HTTPS** - Configurar en Nginx

## 📱 PWA

- [ ] **Iconos PWA** - `pwa-192x192.png` y `pwa-512x512.png` en `client/public/`
- [ ] **Favicon** - Configurado en `index.html`
- [ ] **Manifest** - Configurado correctamente
- [ ] **Service Worker** - Generado correctamente al hacer build
- [ ] **Probar instalación** - Verificar que se pueda instalar como PWA

## 🧪 Pruebas Finales

- [ ] **Acceso web** - Aplicación accesible desde navegador
- [ ] **Login** - Probar login con usuario administrador
- [ ] **Crear rendición** - Probar flujo completo de crear rendición
- [ ] **OCR** - Probar extracción de datos con OCR
- [ ] **Subir archivos** - Probar subida de imágenes/firmas
- [ ] **Notificaciones push** - Activar y recibir notificación de prueba
- [ ] **Emails** - Crear rendición y verificar que llegue email
- [ ] **Descargar reportes** - Probar descarga de PDF y Excel
- [ ] **PWA** - Probar instalación en móvil/escritorio
- [ ] **Responsive** - Verificar en diferentes tamaños de pantalla

## 📝 Archivo .env de Producción

Asegúrate de tener todas estas variables configuradas:

```env
# Base de datos
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sistema_rendiciones
DB_USER=tu_usuario
DB_PASSWORD=tu_password_segura

# JWT
JWT_SECRET=tu_jwt_secret_super_seguro_minimo_64_caracteres

# Servidor
PORT=5000
NODE_ENV=production

# VAPID Keys
VAPID_PUBLIC_KEY=tu_vapid_public_key
VAPID_PRIVATE_KEY=tu_vapid_private_key
VAPID_EMAIL=mailto:admin@tudominio.com

# Email
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_app_password
SMTP_FROM=tu_email@gmail.com

# Frontend
FRONTEND_URL=https://tudominio.com
```

## 🔄 Comandos de Actualización

Cuando necesites actualizar:

```bash
# Actualizar código
cd /var/www/sistema-rendiciones
git pull  # O subir archivos nuevos

# Reinstalar dependencias (si hay cambios)
npm install
cd client && npm install && cd ..

# Reconstruir frontend
cd client && npm run build && cd ..

# Reiniciar aplicación
pm2 restart sistema-rendiciones

# Ver logs
pm2 logs sistema-rendiciones
```

## 📚 Documentación

- [ ] **Leer GUIA-DESPLIEGUE-HOSTINGER.md** - Seguir los pasos detallados
- [ ] **Guardar credenciales** - Guardar todas las contraseñas y keys en lugar seguro
- [ ] **Documentar configuración** - Anotar cualquier configuración personalizada

---

✅ **Una vez completado todo el checklist, tu aplicación estará lista para producción.**

🎉 **¡Buena suerte con el despliegue!**

