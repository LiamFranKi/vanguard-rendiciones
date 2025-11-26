# 🚀 Pasos para Subir a GitHub - Ejecutando Ahora

## ✅ Paso 1: Configurar Usuario de Git

Ejecuta estos comandos en la terminal:

```bash
git config --global user.name "Walter Lozano Alcalde"
git config --global user.email "walterlozanoalcalde@gmail.com"
```

---

## ✅ Paso 2: Inicializar Git

```bash
git init
```

---

## ✅ Paso 3: Agregar Todos los Archivos

```bash
git add .
```

---

## ✅ Paso 4: Hacer el Primer Commit

```bash
git commit -m "Initial commit: Sistema de Rendiciones completo con OCR, PWA y Notificaciones"
```

---

## ✅ Paso 5: Conectar con tu Repositorio de GitHub

```bash
git remote add origin https://github.com/LiamFranKi/vanguard-rendiciones.git
```

---

## ✅ Paso 6: Subir el Código

```bash
git branch -M main
git push -u origin main
```

**Si te pide autenticación:**
- Usuario: `LiamFranKi`
- Contraseña: Usa un **Personal Access Token** (ver instrucciones abajo)

---

## 🔐 Crear Personal Access Token (Si lo necesitas)

1. Ve a: https://github.com/settings/tokens
2. Clic en **"Generate new token"** → **"Generate new token (classic)"**
3. Dale un nombre: `vanguard-rendiciones`
4. Marca el scope: **repo** (marca toda la casilla)
5. Clic en **"Generate token"**
6. **COPIA EL TOKEN** (solo se muestra una vez)
7. Cuando Git te pida la contraseña, usa el **token** en lugar de tu contraseña

---

## 📦 Sobre el Backup de la Base de Datos

Para exportar la BD desde pgAdmin4:

1. Abre pgAdmin4
2. Clic derecho en `sistema_rendiciones` → **Backup...**
3. En **Filename**: Guarda como `database/backup.sql` (o donde prefieras)
4. **Format**: Plain
5. En **Data/Objects**: Marca ✅ **Pre-data**, ✅ **Data**, ✅ **Post-data**
6. En **Options**: Marca ✅ **Include CREATE DATABASE statement**
7. Clic en **Backup**

---

¡Sigamos paso a paso! 🚀

