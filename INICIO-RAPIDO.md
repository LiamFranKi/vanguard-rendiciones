# 🚀 Inicio Rápido - Sistema de Rendiciones

## ✅ Configuración Completa

Ya tienes todo configurado. Ahora solo necesitas:

### 1️⃣ Verificar configuración (opcional)

```bash
npm run check
```

Este comando verificará que tu archivo `.env` esté correctamente configurado.

### 2️⃣ Crear tablas en la base de datos (solo primera vez)

```bash
npm run migrate
```

Esto creará todas las tablas necesarias en tu base de datos `rendiciones`.

### 3️⃣ Crear usuario administrador (solo primera vez)

```bash
npm run seed
```

Esto creará el usuario administrador:
- **DNI:** 12345678
- **Contraseña:** 12345678

### 4️⃣ Iniciar todo el sistema 🎉

```bash
npm run dev
```

Este comando iniciará **automáticamente**:
- ✅ Backend en http://localhost:5000
- ✅ Frontend en http://localhost:3000

Verás ambos servidores corriendo en la misma terminal con colores diferentes.

### 5️⃣ Detener todos los servidores

```bash
npm run kill
```

O simplemente presiona `Ctrl + C` en la terminal.

---

## 📝 Verificar tu archivo .env

Tu archivo `.env` debe tener algo como:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rendiciones
DB_USER=postgres
DB_PASSWORD=tu_contraseña_real_aqui
JWT_SECRET=una_clave_secreta_larga_y_segura
PORT=5000
NODE_ENV=development
```

**Importante:** 
- `DB_NAME` debe ser `rendiciones` (o el nombre que le diste a tu base de datos)
- `DB_PASSWORD` debe ser tu contraseña real de PostgreSQL
- `JWT_SECRET` puede ser cualquier texto largo y seguro

---

## 🎯 Comandos Útiles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Iniciar backend + frontend |
| `npm run kill` | Detener todos los servidores |
| `npm run migrate` | Crear tablas (solo primera vez) |
| `npm run seed` | Crear usuario admin (solo primera vez) |
| `npm run check` | Verificar configuración .env |

---

## 🔐 Primer Login

Después de ejecutar `npm run seed`, puedes iniciar sesión con:

- **URL:** http://localhost:3000
- **DNI:** 12345678
- **Contraseña:** 12345678

¡Listo! 🎉

