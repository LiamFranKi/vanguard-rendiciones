# ⚡ Resumen Rápido: Exportar BD y Subir a GitHub

## 📦 PARTE 1: Exportar Base de Datos (pgAdmin4)

### Pasos Rápidos:

1. **Abre pgAdmin4**
2. **Clic derecho** en la base de datos `sistema_rendiciones`
3. Selecciona **Backup...**
4. Configura:
   - **Filename**: Elige dónde guardar (ej: `C:\sistema-rendiciones\database\backup.sql`)
   - **Format**: **Plain**
   - **Encoding**: **UTF8**
   - En **Data/Objects**: ✅ Marca **Pre-data**, **Data**, **Post-data**
   - En **Options**: ✅ Marca **Include CREATE DATABASE statement**
5. Clic en **Backup**
6. ✅ Listo! Tu backup está guardado

**📖 Guía completa**: Ver `GUIA-EXPORTAR-BASE-DATOS.md`

---

## 🚀 PARTE 2: Subir a GitHub

### Comandos Rápidos (Copiar y Pegar):

```bash
# Ir a la carpeta del proyecto
cd c:\sistema-rendiciones

# Inicializar Git
git init

# Configurar usuario (solo primera vez)
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@gmail.com"

# Agregar todos los archivos
git add .

# Hacer commit inicial
git commit -m "Initial commit: Sistema de Rendiciones completo con OCR, PWA y Notificaciones"

# Conectar con GitHub (reemplaza TU_USUARIO con tu usuario)
git remote add origin https://github.com/TU_USUARIO/sistema-rendiciones.git

# Subir código
git branch -M main
git push -u origin main
```

### Antes de Ejecutar:

1. ✅ Crear repositorio en GitHub (ve a github.com → New repository)
2. ✅ Verificar que `.gitignore` está bien (ya está configurado)
3. ✅ NO incluir `.env`, `node_modules/`, `uploads/`

**📖 Guía completa**: Ver `GUIA-SUBIR-A-GITHUB.md`

---

## ⚠️ IMPORTANTE - Antes de Subir:

### Verificar que estos archivos NO se suban:

- ❌ `.env` (contiene datos sensibles)
- ❌ `node_modules/` (muy pesado)
- ❌ `uploads/` (archivos de usuarios)

### El `.gitignore` ya está configurado, pero verifica:

```bash
git status
```

Si ves `.env`, `node_modules/` o `uploads/` en verde, algo está mal.

---

## 🔐 Si GitHub Pide Autenticación:

1. Ve a: GitHub.com → Settings → Developer settings → Personal access tokens
2. Crea un nuevo token con scope **repo**
3. Usa ese token como contraseña cuando Git lo pida

---

¡Éxito! 🎉

