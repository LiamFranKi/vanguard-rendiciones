# 📋 Configuración del Sistema

## ✅ Comandos Disponibles

### Desarrollo

```bash
# Levantar backend y frontend simultáneamente
npm run dev
```

Este comando iniciará:
- **Backend** en http://localhost:5000
- **Frontend** en http://localhost:3000

### Detener Servidores

```bash
# Detener todos los servidores
npm run kill
```

### Base de Datos

```bash
# Crear tablas (solo la primera vez)
npm run migrate

# Crear usuario administrador (solo la primera vez)
npm run seed
```

## 📝 Configuración del archivo .env

Asegúrate de tener un archivo `.env` en la raíz del proyecto con:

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

**Importante:** 
- Reemplaza `tu_contraseña_aqui` con tu contraseña real de PostgreSQL
- Cambia `JWT_SECRET` por una clave segura

## 🚀 Inicio Rápido

1. **Configurar .env** (si no lo has hecho)
   ```bash
   npm run setup
   ```
   O crea el archivo `.env` manualmente

2. **Crear tablas en la base de datos** (solo primera vez)
   ```bash
   npm run migrate
   ```

3. **Crear usuario administrador** (solo primera vez)
   ```bash
   npm run seed
   ```

4. **Iniciar servidores**
   ```bash
   npm run dev
   ```

5. **Abrir navegador**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api

## 🔐 Credenciales por Defecto

Después de ejecutar `npm run seed`:

- **DNI:** 12345678
- **Contraseña:** 12345678
- **Rol:** Administrador

## 🛑 Detener Servidores

Para detener todos los servidores:

```bash
npm run kill
```

O presiona `Ctrl + C` en la terminal donde corren.

## 📂 Estructura de Carpetas

```
sistema-rendiciones/
├── .env                    # Configuración (crear manualmente)
├── package.json            # Scripts principales
├── server.js               # Servidor backend
├── scripts/
│   └── kill-processes.js   # Script para detener procesos
├── client/                 # Frontend React
│   └── package.json
└── database/
    └── schema.sql          # Esquema de base de datos
```

