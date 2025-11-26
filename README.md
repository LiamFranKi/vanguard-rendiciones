# 📊 Sistema de Rendición de Gastos

Sistema completo para gestión de rendiciones de gastos con reconocimiento óptico de caracteres (OCR), generación de reportes PDF/Excel, PWA y notificaciones push/email.

## 🚀 Características Principales

- ✅ **Autenticación con roles** (Administrador/Usuario/Contador)
- ✅ **Captura de imágenes** desde cámara o archivo (PC y móvil)
- ✅ **OCR automático** para extracción de datos de documentos
- ✅ **Edición manual** de campos extraídos
- ✅ **Generación de reportes** en PDF y Excel con firma digital
- ✅ **PWA** (Progressive Web App) para uso en móvil y escritorio
- ✅ **Notificaciones Push** y Email en tiempo real
- ✅ **Diseño responsive** optimizado para web y móvil
- ✅ **Gestión de usuarios** con firma digital
- ✅ **Filtros y paginación** para búsqueda eficiente
- ✅ **Landing page** profesional

## 📋 Requisitos

- Node.js 18+
- PostgreSQL 12+
- npm o yarn

## 🛠️ Instalación Rápida

### 1. Clonar el repositorio

```bash
git clone https://github.com/TU_USUARIO/sistema-rendiciones.git
cd sistema-rendiciones
```

### 2. Configurar Backend

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno
cp env.example .env
# Editar .env con tus credenciales

# Ejecutar migraciones
npm run migrate:001
npm run migrate:002
npm run migrate:003

# Crear usuario administrador
npm run seed

# Generar VAPID keys para notificaciones (opcional)
npm run generate-vapid
```

### 3. Configurar Frontend

```bash
cd client
npm install
cd ..
```

### 4. Iniciar Servidores

```bash
# Iniciar backend y frontend simultáneamente
npm run dev
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:5000/api

## 🔐 Credenciales por Defecto

Después de ejecutar `npm run seed`:

- **DNI**: 12345678
- **Contraseña**: 12345678
- **Rol**: Administrador

## 📄 Tipos de Documentos Soportados

1. **Factura** - Con OCR especializado
2. **Boleta de Venta** - Con OCR especializado
3. **Recibo de Caja** - Con OCR especializado
4. **Recibo** - Con OCR especializado
5. **Recibo por Honorario** - Con OCR especializado
6. **Libre** - Formulario manual sin OCR

## 🗄️ Estructura de Base de Datos

- **usuarios**: Gestión de usuarios con roles y firmas
- **rendiciones**: Registro de rendiciones con estados (pendiente/procesada)
- **documentos**: Documentos procesados en cada rendición
- **push_subscriptions**: Suscripciones para notificaciones push
- **notificaciones**: Historial de notificaciones

## 📦 Tecnologías Utilizadas

### Backend
- Node.js + Express
- PostgreSQL
- Tesseract.js (OCR)
- PDFKit (generación PDF)
- ExcelJS (generación Excel)
- JWT (autenticación)
- Web Push API (notificaciones push)
- Nodemailer (emails)

### Frontend
- React 18
- React Router
- Vite
- SweetAlert2
- Axios
- PWA (Vite PWA Plugin)
- Web Speech API (entrada por voz)

## 🚀 Despliegue

Para producción:

```bash
# Construir frontend
cd client
npm run build
cd ..

# Usar PM2 para mantener el servidor corriendo
pm2 start ecosystem.config.js
```

Ver guía completa en: `GUIA-DESPLIEGUE-HOSTINGER.md`

## 📚 Documentación

- `GUIA-EXPORTAR-BASE-DATOS.md` - Exportar BD desde pgAdmin4
- `GUIA-SUBIR-A-GITHUB.md` - Subir proyecto a GitHub
- `GUIA-DESPLIEGUE-HOSTINGER.md` - Desplegar en VPS Hostinger
- `CHECKLIST-PRODUCCION.md` - Checklist antes de producción
- `GUIA-NOTIFICACIONES.md` - Configurar notificaciones

## 🔐 Variables de Entorno

Ver `env.example` para todas las variables necesarias. Las principales:

```env
DB_HOST=localhost
DB_NAME=sistema_rendiciones
JWT_SECRET=tu_secret_seguro
VAPID_PUBLIC_KEY=...
VAPID_PRIVATE_KEY=...
SMTP_HOST=smtp.gmail.com
FRONTEND_URL=http://localhost:3000
```

## 📝 Notas

- El OCR funciona mejor con imágenes de buena calidad y buen contraste
- La contraseña inicial de los usuarios es su DNI
- Los reportes PDF incluyen la firma digital del usuario si está disponible
- Las notificaciones push requieren HTTPS en producción (o localhost para desarrollo)

## 📄 Licencia

Este proyecto es privado.

---

**Desarrollado con ❤️ para gestión eficiente de rendiciones**
