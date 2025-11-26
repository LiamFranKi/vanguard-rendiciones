# 🚀 Guía de Despliegue en Hostinger VPS

Esta guía te ayudará a desplegar el Sistema de Rendiciones en un VPS de Hostinger.

## 📋 Requisitos Previos

- VPS de Hostinger con acceso SSH
- Node.js 18+ instalado
- PostgreSQL instalado
- Nginx instalado (opcional pero recomendado)
- Dominio configurado (opcional)

## 🔧 Paso 1: Preparar el Servidor

### 1.1 Conectar al VPS

```bash
ssh root@tu-ip-o-dominio
```

### 1.2 Instalar Node.js 18+

```bash
# Actualizar sistema
apt update && apt upgrade -y

# Instalar Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | bash -
apt install -y nodejs

# Verificar instalación
node --version
npm --version
```

### 1.3 Instalar PostgreSQL

```bash
apt install -y postgresql postgresql-contrib

# Iniciar PostgreSQL
systemctl start postgresql
systemctl enable postgresql

# Crear usuario y base de datos
sudo -u postgres psql
```

Dentro de PostgreSQL:

```sql
CREATE DATABASE sistema_rendiciones;
CREATE USER rendiciones_user WITH PASSWORD 'tu_password_segura';
GRANT ALL PRIVILEGES ON DATABASE sistema_rendiciones TO rendiciones_user;
\q
```

### 1.4 Instalar Nginx (opcional pero recomendado)

```bash
apt install -y nginx
systemctl start nginx
systemctl enable nginx
```

## 📦 Paso 2: Subir el Código

### 2.1 Crear directorio para la aplicación

```bash
mkdir -p /var/www/sistema-rendiciones
cd /var/www/sistema-rendiciones
```

### 2.2 Subir archivos

Opciones:

**Opción A: Clonar desde Git (recomendado)**
```bash
git clone https://github.com/tu-usuario/sistema-rendiciones.git .
```

**Opción B: Subir vía SCP/SFTP**
```bash
# Desde tu máquina local
scp -r sistema-rendiciones/* root@tu-servidor:/var/www/sistema-rendiciones/
```

**Opción C: Usar FileZilla o similar**
- Conecta vía SFTP
- Sube todos los archivos a `/var/www/sistema-rendiciones/`

## 🔐 Paso 3: Configurar Variables de Entorno

### 3.1 Crear archivo .env

```bash
cd /var/www/sistema-rendiciones
nano .env
```

### 3.2 Configurar variables

```env
# Base de datos PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sistema_rendiciones
DB_USER=rendiciones_user
DB_PASSWORD=tu_password_segura

# JWT Secret (generar uno nuevo y seguro)
JWT_SECRET=tu_jwt_secret_super_seguro_minimo_64_caracteres

# Puerto del servidor (puede cambiar según configuración)
PORT=5000

# Entorno
NODE_ENV=production

# VAPID Keys para Push Notifications
VAPID_PUBLIC_KEY=tu_vapid_public_key
VAPID_PRIVATE_KEY=tu_vapid_private_key
VAPID_EMAIL=mailto:admin@tudominio.com

# Configuración de Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_app_password
SMTP_FROM=tu_email@gmail.com

# URL del Frontend (IMPORTANTE: cambiar a tu dominio)
FRONTEND_URL=https://tudominio.com
```

**⚠️ IMPORTANTE:** 
- Cambia `FRONTEND_URL` a tu dominio real (ej: `https://rendiciones.tudominio.com`)
- Genera nuevas VAPID keys para producción: `npm run generate-vapid`
- Usa un JWT_SECRET seguro y único para producción

## 🏗️ Paso 4: Construir y Preparar

### 4.1 Instalar dependencias

```bash
# Dependencias del backend
npm install

# Dependencias del frontend
cd client
npm install
cd ..
```

### 4.2 Construir frontend para producción

```bash
cd client
npm run build
cd ..
```

Esto creará la carpeta `client/dist` con los archivos optimizados.

### 4.3 Ejecutar migraciones de base de datos

```bash
npm run migrate:001
npm run migrate:002
npm run migrate:003
```

### 4.4 Crear usuario administrador

```bash
npm run seed
```

## 🔄 Paso 5: Configurar PM2 (Process Manager)

PM2 mantendrá la aplicación corriendo y la reiniciará automáticamente.

### 5.1 Instalar PM2

```bash
npm install -g pm2
```

### 5.2 Crear archivo de configuración PM2

```bash
nano ecosystem.config.js
```

Contenido:

```javascript
module.exports = {
  apps: [{
    name: 'sistema-rendiciones',
    script: './server.js',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    merge_logs: true,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
```

### 5.3 Crear directorio de logs

```bash
mkdir -p logs
```

### 5.4 Iniciar aplicación con PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

Esto configurará PM2 para iniciar automáticamente después de reiniciar el servidor.

## 🌐 Paso 6: Configurar Nginx (Proxy Reverso)

### 6.1 Crear configuración de Nginx

```bash
nano /etc/nginx/sites-available/sistema-rendiciones
```

Contenido:

```nginx
server {
    listen 80;
    server_name tudominio.com www.tudominio.com;

    # Redirigir HTTP a HTTPS (después de configurar SSL)
    # return 301 https://$server_name$request_uri;

    # Por ahora, permitir HTTP (cambiar después de SSL)
    
    # Servir archivos estáticos del frontend
    location / {
        root /var/www/sistema-rendiciones/client/dist;
        try_files $uri $uri/ /index.html;
    }

    # Proxy para API del backend
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Proxy para archivos estáticos (uploads, firmas, documentos)
    location ~ ^/(uploads|firmas|documentos) {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Archivos estáticos del frontend (JS, CSS, imágenes)
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        root /var/www/sistema-rendiciones/client/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    # Tamaño máximo de archivos subidos
    client_max_body_size 10M;
}
```

### 6.2 Habilitar el sitio

```bash
ln -s /etc/nginx/sites-available/sistema-rendiciones /etc/nginx/sites-enabled/
nginx -t
systemctl reload nginx
```

## 🔒 Paso 7: Configurar SSL (HTTPS) con Let's Encrypt

### 7.1 Instalar Certbot

```bash
apt install -y certbot python3-certbot-nginx
```

### 7.2 Obtener certificado SSL

```bash
certbot --nginx -d tudominio.com -d www.tudominio.com
```

Sigue las instrucciones. Certbot actualizará automáticamente la configuración de Nginx.

### 7.3 Verificar renovación automática

```bash
certbot renew --dry-run
```

## 📁 Paso 8: Configurar Permisos y Carpetas

### 8.1 Crear carpetas necesarias

```bash
cd /var/www/sistema-rendiciones
mkdir -p uploads/firmas
mkdir -p uploads/documentos
chmod -R 755 uploads
```

### 8.2 Ajustar permisos

```bash
chown -R www-data:www-data /var/www/sistema-rendiciones
chmod -R 755 /var/www/sistema-rendiciones
```

## ✅ Paso 9: Verificar que Todo Funciona

### 9.1 Verificar estado de PM2

```bash
pm2 status
pm2 logs sistema-rendiciones
```

### 9.2 Verificar Nginx

```bash
systemctl status nginx
```

### 9.3 Probar la aplicación

Abre en el navegador:
- `http://tudominio.com` (o `https://` si configuraste SSL)

## 🔧 Comandos Útiles

### Ver logs de la aplicación

```bash
pm2 logs sistema-rendiciones
```

### Reiniciar aplicación

```bash
pm2 restart sistema-rendiciones
```

### Detener aplicación

```bash
pm2 stop sistema-rendiciones
```

### Ver estado

```bash
pm2 status
```

### Actualizar código

```bash
cd /var/www/sistema-rendiciones
git pull  # Si usas Git
# O subir nuevos archivos vía SFTP

# Reconstruir frontend si cambió
cd client
npm run build
cd ..

# Reiniciar aplicación
pm2 restart sistema-rendiciones
```

## 🔄 Actualización de Frontend

Si cambias algo en el frontend:

```bash
cd /var/www/sistema-rendiciones/client
npm run build
pm2 restart sistema-rendiciones
```

## 🔄 Actualización de Backend

Si cambias algo en el backend:

```bash
cd /var/www/sistema-rendiciones
npm install  # Si hay nuevas dependencias
pm2 restart sistema-rendiciones
```

## 📝 Checklist Final

- [ ] Node.js 18+ instalado
- [ ] PostgreSQL instalado y configurado
- [ ] Base de datos creada
- [ ] Código subido al servidor
- [ ] Archivo `.env` configurado con todas las variables
- [ ] Dependencias instaladas (backend y frontend)
- [ ] Frontend construido (`npm run build` en `client/`)
- [ ] Migraciones ejecutadas
- [ ] Usuario administrador creado
- [ ] PM2 instalado y aplicación corriendo
- [ ] Nginx configurado
- [ ] SSL configurado (Let's Encrypt)
- [ ] Permisos de carpetas configurados
- [ ] Aplicación accesible desde el navegador
- [ ] Push notifications funcionando (probar activando notificaciones)
- [ ] Emails funcionando (probar creando una rendición)

## 🆘 Troubleshooting

### Error: No se puede conectar a la base de datos

- Verifica que PostgreSQL esté corriendo: `systemctl status postgresql`
- Verifica credenciales en `.env`
- Verifica que la base de datos exista: `sudo -u postgres psql -l`

### Error: Puerto 5000 ya en uso

- Cambia el puerto en `.env` y en `ecosystem.config.js`
- O detén el proceso que usa el puerto: `lsof -i :5000`

### Error: No se cargan las imágenes

- Verifica permisos: `chmod -R 755 uploads`
- Verifica que la carpeta exista: `ls -la uploads/`
- Verifica configuración de Nginx para `/uploads`

### Error: Push notifications no funcionan

- Verifica que `FRONTEND_URL` esté correctamente configurado (HTTPS)
- Verifica que las VAPID keys estén configuradas
- Verifica en la consola del navegador si hay errores
- Las push notifications solo funcionan en HTTPS (o localhost)

## 📚 Recursos Adicionales

- [Documentación de PM2](https://pm2.keymetrics.io/)
- [Documentación de Nginx](https://nginx.org/en/docs/)
- [Documentación de Let's Encrypt](https://letsencrypt.org/docs/)

---

¡Listo! Tu aplicación debería estar funcionando en producción. 🎉

