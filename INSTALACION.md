# Guía de Instalación - Sistema de Rendición de Gastos

## Pasos de Instalación

### 1. Configurar Base de Datos PostgreSQL

```bash
# Crear base de datos
createdb sistema_rendiciones

# O usando psql
psql -U postgres
CREATE DATABASE sistema_rendiciones;
\q
```

### 2. Configurar Backend

```bash
# Instalar dependencias
npm install

# Copiar archivo de configuración
cp env.example .env

# Editar .env con tus credenciales
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=sistema_rendiciones
# DB_USER=postgres
# DB_PASSWORD=tu_password_aqui
# JWT_SECRET=genera_un_secret_seguro_aqui
```

### 3. Ejecutar Migraciones y Seed

```bash
# Ejecutar migraciones (crear tablas)
npm run migrate

# Crear usuario administrador por defecto
npm run seed
```

**Credenciales por defecto:**
- DNI: `12345678`
- Contraseña: `12345678`

### 4. Configurar Frontend

```bash
cd client

# Instalar dependencias
npm install
```

### 5. Iniciar Servidores

**Terminal 1 - Backend:**
```bash
npm run dev
```
Servidor corriendo en: http://localhost:5000

**Terminal 2 - Frontend:**
```bash
cd client
npm run dev
```
Aplicación corriendo en: http://localhost:3000

### 6. Generar Iconos PWA (Opcional)

Los iconos PWA son necesarios para instalar la app como PWA. Puedes:
- Usar https://realfavicongenerator.net/
- Crear imágenes de 192x192 y 512x512 pixels
- Colocarlas en `client/public/` como `pwa-192x192.png` y `pwa-512x512.png`

## Estructura de Carpetas

```
sistema-rendiciones/
├── database/
│   ├── config.js          # Configuración de PostgreSQL
│   ├── schema.sql         # Esquema de base de datos
│   └── seed.js            # Datos iniciales
├── middleware/
│   └── auth.js            # Middleware de autenticación
├── routes/
│   ├── auth.js            # Rutas de autenticación
│   ├── usuarios.js        # Rutas de usuarios
│   ├── rendiciones.js     # Rutas de rendiciones
│   └── reportes.js        # Rutas de reportes
├── utils/
│   └── ocr.js             # Utilidades de OCR
├── uploads/               # Archivos subidos (se crea automáticamente)
├── client/                # Frontend React
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   ├── pages/         # Páginas
│   │   ├── context/       # Context API
│   │   └── utils/         # Utilidades
│   └── public/            # Archivos públicos
└── server.js              # Servidor principal
```

## Funcionalidades de Captura de Imágenes

El sistema soporta múltiples formas de captura:

1. **Cámara del dispositivo móvil**: Usa la API getUserMedia para acceso directo a la cámara
2. **Selector de archivos**: Permite seleccionar imágenes guardadas (móvil y PC)
3. **Captura optimizada**: En móviles, intenta usar la cámara trasera para mejor calidad

## Notas Importantes

- La contraseña inicial de los usuarios es su DNI
- Los reportes PDF y Excel se generan dinámicamente
- El OCR funciona mejor con imágenes de alta calidad y buen contraste
- El sistema está optimizado para PWA y funciona offline parcialmente

