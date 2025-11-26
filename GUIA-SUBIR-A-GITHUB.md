# 🚀 Guía Paso a Paso: Subir Proyecto a GitHub

Esta guía te ayudará a subir tu proyecto completo a GitHub de forma segura.

---

## 📋 PREPARACIÓN PREVIA

### 1. Verificar que Git esté instalado

Abre PowerShell o CMD y ejecuta:

```bash
git --version
```

Si no está instalado, descárgalo desde: https://git-scm.com/downloads

---

### 2. Crear cuenta en GitHub (si no la tienes)

1. Ve a: https://github.com
2. Clic en **Sign up**
3. Completa el registro

---

### 3. Crear un repositorio nuevo en GitHub

1. Inicia sesión en GitHub
2. Clic en el botón **"+"** (arriba derecha)
3. Selecciona **"New repository"**

4. Configura el repositorio:
   - **Repository name**: `sistema-rendiciones` (o el nombre que prefieras)
   - **Description**: "Sistema de Rendición de Gastos con OCR"
   - **Visibility**: 
     - ✅ **Private** (recomendado para proyectos privados)
     - O **Public** (si quieres que sea público)
   - ❌ **NO marques** "Initialize with README" (ya tenemos archivos)
   - ❌ **NO marques** "Add .gitignore" (ya tenemos uno)
   - ❌ **NO marques** "Choose a license" (por ahora)

5. Clic en **"Create repository"**

6. **IMPORTANTE**: GitHub te mostrará una URL. Guárdala, será algo como:
   ```
   https://github.com/TU_USUARIO/sistema-rendiciones.git
   ```

---

## 📋 PASO 1: Verificar/Configurar .gitignore

Vamos a asegurarnos de que el `.gitignore` esté correcto:

### Archivos que NO deben subirse:

- ✅ `.env` (variables de entorno con datos sensibles)
- ✅ `node_modules/` (dependencias - muy pesadas)
- ✅ `uploads/` (archivos subidos - pueden ser pesados)
- ✅ `*.log` (archivos de log)
- ✅ `dist/` y `build/` (archivos compilados)

Verifica que tu `.gitignore` tenga al menos esto:

```gitignore
node_modules/
.env
uploads/
*.log
.DS_Store
dist/
build/
coverage/
```

---

## 📋 PASO 2: Inicializar Git en el Proyecto

Abre PowerShell/CMD en la carpeta del proyecto (`c:\sistema-rendiciones`):

```bash
cd c:\sistema-rendiciones
```

### Inicializar el repositorio:

```bash
git init
```

---

## 📋 PASO 3: Configurar Git (Primera vez solo)

Si es la primera vez que usas Git, configura tu nombre y email:

```bash
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@gmail.com"
```

---

## 📋 PASO 4: Agregar Archivos al Repositorio

### Ver qué archivos se van a agregar:

```bash
git status
```

Esto mostrará todos los archivos. Los que aparezcan en rojo son nuevos/no rastreados.

### Agregar TODOS los archivos:

```bash
git add .
```

Esto agregará todos los archivos (respetando el `.gitignore`)

### Verificar qué se agregó:

```bash
git status
```

Ahora deberías ver los archivos en verde (staged/listos para commit)

---

## 📋 PASO 5: Hacer el Primer Commit

```bash
git commit -m "Initial commit: Sistema de Rendiciones completo"
```

O un mensaje más descriptivo:

```bash
git commit -m "Initial commit: Sistema de Rendición de Gastos con OCR, PWA y Notificaciones"
```

---

## 📋 PASO 6: Conectar con GitHub

### Agregar el repositorio remoto:

```bash
git remote add origin https://github.com/TU_USUARIO/sistema-rendiciones.git
```

**Reemplaza `TU_USUARIO`** con tu usuario de GitHub.

### Verificar que se agregó:

```bash
git remote -v
```

Deberías ver algo como:
```
origin  https://github.com/TU_USUARIO/sistema-rendiciones.git (fetch)
origin  https://github.com/TU_USUARIO/sistema-rendiciones.git (push)
```

---

## 📋 PASO 7: Subir el Código a GitHub

### Subir al branch main:

```bash
git branch -M main
git push -u origin main
```

**Nota**: Si GitHub te pide autenticación:
- Si te pide usuario y contraseña, GitHub ya no acepta contraseñas normales
- Necesitas crear un **Personal Access Token** (ver sección de autenticación abajo)

---

## 🔐 AUTENTICACIÓN EN GITHUB (Si te lo pide)

### Opción 1: Personal Access Token (Recomendado)

1. En GitHub, ve a: **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. Clic en **"Generate new token"**
3. Dale un nombre: `sistema-rendiciones`
4. Selecciona el scope: **repo** (marca la casilla)
5. Clic en **"Generate token"**
6. **COPIA EL TOKEN** (solo se muestra una vez)

7. Cuando Git te pida la contraseña, usa el **token** en lugar de tu contraseña

### Opción 2: GitHub Desktop (Más fácil)

1. Descarga GitHub Desktop: https://desktop.github.com
2. Inicia sesión con tu cuenta
3. En GitHub Desktop:
   - **File** → **Add Local Repository**
   - Selecciona la carpeta `c:\sistema-rendiciones`
   - Clic en **Publish repository**
   - Selecciona el repositorio que creaste
   - Clic en **Publish**

---

## 📋 PASO 8: Verificar en GitHub

1. Ve a tu repositorio en GitHub: `https://github.com/TU_USUARIO/sistema-rendiciones`
2. Deberías ver todos tus archivos subidos
3. Verifica que **NO** aparezcan:
   - ❌ `.env`
   - ❌ `node_modules/`
   - ❌ `uploads/`
   - ❌ Archivos `.log`

---

## ✅ Checklist Final

Antes de subir, verifica:

- [ ] `.gitignore` configurado correctamente
- [ ] `.env` NO está en el repositorio
- [ ] `node_modules/` NO está en el repositorio
- [ ] `uploads/` NO está en el repositorio
- [ ] Archivos sensibles NO están incluidos
- [ ] Repositorio creado en GitHub
- [ ] Git inicializado localmente
- [ ] Archivos agregados y commit realizados
- [ ] Código subido a GitHub exitosamente

---

## 🔄 Actualizar Código en el Futuro

Cuando hagas cambios y quieras subirlos:

```bash
# Ver qué cambió
git status

# Agregar cambios
git add .

# Hacer commit
git commit -m "Descripción de los cambios"

# Subir a GitHub
git push
```

---

## 📚 Comandos Útiles

```bash
# Ver el historial de commits
git log

# Ver qué archivos están siendo rastreados
git ls-files

# Ver qué archivos están ignorados
git status --ignored

# Ver diferencias antes de commitear
git diff
```

---

## 🆘 Problemas Comunes

### Error: "fatal: remote origin already exists"

**Solución:**
```bash
git remote remove origin
git remote add origin https://github.com/TU_USUARIO/sistema-rendiciones.git
```

### Error: "Permission denied"

**Solución:** 
- Verifica que el token de acceso sea correcto
- O usa GitHub Desktop

### Error: "Large files detected"

**Solución:**
- Verifica que `node_modules/` y `uploads/` estén en `.gitignore`
- Si ya los subiste, puedes eliminarlos del historial (avanzado)

---

## 🎯 Siguientes Pasos Después de Subir

1. Agregar un README.md descriptivo (opcional pero recomendado)
2. Configurar variables de entorno en tu servidor
3. Seguir la guía de despliegue en Hostinger

---

## 📝 Resumen de Comandos (Copia y Pega)

```bash
# 1. Ir a la carpeta del proyecto
cd c:\sistema-rendiciones

# 2. Inicializar Git
git init

# 3. Configurar usuario (solo primera vez)
git config --global user.name "Tu Nombre"
git config --global user.email "tu-email@gmail.com"

# 4. Agregar archivos
git add .

# 5. Hacer commit
git commit -m "Initial commit: Sistema de Rendiciones completo"

# 6. Conectar con GitHub
git remote add origin https://github.com/TU_USUARIO/sistema-rendiciones.git

# 7. Subir código
git branch -M main
git push -u origin main
```

---

¡Listo! Tu proyecto estará en GitHub. 🎉

