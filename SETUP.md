# 🔧 Guía de Configuración Rápida

## ✅ Pasos Completados

1. ✅ Dependencias del backend instaladas
2. ✅ Dependencias del frontend instaladas

## 📝 Paso 1: Configurar el archivo .env

Tienes dos opciones:

### Opción A: Script automático (Recomendado)

```bash
npm run setup
```

Este script te preguntará por los datos de PostgreSQL y creará el archivo `.env` automáticamente.

### Opción B: Manual

Crea un archivo llamado `.env` en la raíz del proyecto con este contenido:

```env
# Base de datos PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rendiciones
DB_USER=postgres
DB_PASSWORD=tu_contraseña_aqui

# JWT Secret (puedes usar cualquier texto largo y seguro)
JWT_SECRET=mi_clave_secreta_super_segura_1234567890

# Puerto del servidor
PORT=5000

# Entorno
NODE_ENV=development
```

**Importante:** Reemplaza `tu_contraseña_aqui` con tu contraseña real de PostgreSQL.

## 🗄️ Paso 2: Ejecutar Migraciones

Una vez creado el archivo `.env`, ejecuta:

```bash
npm run migrate
```

Esto creará todas las tablas necesarias en tu base de datos.

## 👤 Paso 3: Crear Usuario Administrador

```bash
npm run seed
```

Esto creará el usuario administrador por defecto:
- **DNI:** 12345678
- **Contraseña:** 12345678

## 🚀 Paso 4: Iniciar el Sistema

### Terminal 1 - Backend:
```bash
npm run dev
```

### Terminal 2 - Frontend:
```bash
cd client
npm run dev
```

Luego abre tu navegador en: http://localhost:3000

## 🎉 ¡Listo!

Ya puedes iniciar sesión con:
- DNI: `12345678`
- Contraseña: `12345678`

---

### ❓ Problemas Comunes

**Error de conexión a PostgreSQL:**
- Verifica que PostgreSQL esté corriendo
- Revisa que el usuario y contraseña sean correctos en el `.env`
- Asegúrate de que la base de datos "rendiciones" exista

**Error al ejecutar migraciones:**
- Verifica que el archivo `.env` exista
- Revisa que las credenciales de PostgreSQL sean correctas
- Asegúrate de tener permisos para crear tablas

