# 🔐 Guía: JWT_SECRET y Configuración de Datos

## 📋 ¿Para qué sirve JWT_SECRET?

**JWT_SECRET** es una clave secreta que se usa para **firmar y verificar los tokens JWT** (JSON Web Tokens) que se utilizan para la autenticación de usuarios.

### ¿Qué hace?
- **Firma los tokens**: Cuando un usuario inicia sesión, el servidor crea un token JWT y lo "firma" usando esta clave
- **Verifica los tokens**: Cuando el usuario hace una petición, el servidor verifica que el token es válido usando la misma clave
- **Seguridad**: Sin esta clave, nadie puede falsificar tokens de autenticación

### ¿Puedo usar el mismo JWT_SECRET de otros sistemas?

**Técnicamente SÍ puedes**, pero **NO es recomendable** por seguridad:

✅ **Ventajas de usar uno nuevo:**
- Mayor seguridad: si un sistema es comprometido, los otros no se ven afectados
- Mejores prácticas de seguridad
- Cada sistema tiene su propia clave independiente

❌ **Desventajas de reutilizar:**
- Si alguien obtiene la clave, puede acceder a todos los sistemas que la usen
- Menor seguridad general

## 🔑 ¿Cómo obtener o generar un JWT_SECRET?

### **Opción 1: Generar uno nuevo (Recomendado)**

Puedes generar un JWT_SECRET seguro de varias formas:

#### **A) Usando Node.js:**
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

#### **B) Usando OpenSSL (si lo tienes instalado):**
```bash
openssl rand -hex 64
```

#### **C) Generar en línea:**
- Visita: https://generate-secret.vercel.app/64
- O cualquier generador de strings aleatorios

#### **D) Manualmente:**
Crea una cadena larga y aleatoria de al menos 32 caracteres (recomendado 64+).

### **Opción 2: Reutilizar uno existente**

Si decides reutilizar uno de otro sistema, simplemente cópialo y pégalo en tu `.env`:

```env
JWT_SECRET=tu_secret_existente_aqui
```

⚠️ **Importante**: Asegúrate de que sea una cadena larga (mínimo 32 caracteres) y compleja.

---

## 📧 ¿Dónde conseguir los datos de SMTP (Email)?

Para las notificaciones por email, necesitas configurar un servidor SMTP. Aquí las opciones más comunes:

### **1. Gmail (Recomendado para pruebas)**

#### **Configuración:**
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_app_password  # ⚠️ NO tu contraseña normal
SMTP_FROM=tu_email@gmail.com
```

#### **Cómo obtener App Password de Gmail:**
1. Ve a tu cuenta de Google: https://myaccount.google.com/
2. Activa **"Verificación en 2 pasos"** (si no la tienes activada)
3. Ve a **"Seguridad"** → **"Contraseñas de aplicaciones"**
4. Selecciona "Otra (nombre personalizado)" → Escribe "Sistema Rendiciones"
5. Google te dará una contraseña de 16 caracteres → **Esta es tu SMTP_PASS**

### **2. Outlook/Hotmail**

```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@outlook.com
SMTP_PASS=tu_password
SMTP_FROM=tu_email@outlook.com
```

### **3. Yahoo**

```env
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@yahoo.com
SMTP_PASS=tu_app_password
SMTP_FROM=tu_email@yahoo.com
```

### **4. Otros proveedores (SendGrid, Mailgun, etc.)**

Si usas servicios profesionales de email:
- **SendGrid**: Obtén las credenciales en tu dashboard
- **Mailgun**: Obtén las credenciales en tu dashboard
- **AWS SES**: Configura las credenciales en AWS

---

## 🔔 ¿Dónde conseguir las VAPID Keys?

Las **VAPID keys** son necesarias para las notificaciones push del navegador.

### **Generar VAPID Keys:**

#### **Opción 1: Usando el script del proyecto (Recomendado)**

```bash
npm run generate-vapid
```

Esto generará automáticamente las keys y las mostrará en la consola.

#### **Opción 2: Manualmente con web-push**

```bash
npx web-push generate-vapid-keys
```

Esto mostrará algo como:
```
Public Key: BJx...xyz
Private Key: abc...123
```

### **¿Qué son las VAPID Keys?**
- **Public Key**: Se comparte con el navegador (no es secreta)
- **Private Key**: Es secreta, solo la conoce el servidor
- Se usan para autenticar tu servidor con los servicios de push del navegador

---

## 📝 Resumen de Datos Necesarios

### **1. JWT_SECRET** ✅
- **Qué es**: Clave para firmar tokens de autenticación
- **Cómo obtenerlo**: Generar nuevo (recomendado) o reutilizar uno existente
- **Comando**: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`

### **2. VAPID Keys** 🔔
- **Qué es**: Claves para notificaciones push
- **Cómo obtenerlo**: `npm run generate-vapid`
- **Dónde**: Se generan automáticamente

### **3. SMTP (Email)** 📧
- **Qué es**: Configuración del servidor de email
- **Cómo obtenerlo**: Usar Gmail, Outlook, o servicio profesional
- **Dónde**: 
  - Gmail: App Password desde Google Account
  - Outlook: Tu contraseña normal
  - Otros: Dashboard del proveedor

### **4. Base de Datos** 🗄️
- **DB_HOST**: `localhost` (o IP del servidor)
- **DB_PORT**: `5432` (puerto estándar de PostgreSQL)
- **DB_NAME**: `sistema_rendiciones` (o el nombre que elegiste)
- **DB_USER**: `postgres` (o tu usuario)
- **DB_PASSWORD**: La contraseña que configuraste en PostgreSQL

---

## 🚀 Ejemplo de Archivo .env Completo

```env
# Base de datos PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sistema_rendiciones
DB_USER=postgres
DB_PASSWORD=tu_password_postgres

# JWT Secret (generar uno nuevo con el comando de arriba)
JWT_SECRET=tu_jwt_secret_generado_aqui_muy_largo_y_seguro_minimo_32_caracteres

# Puerto del servidor
PORT=5000

# Entorno
NODE_ENV=development

# VAPID Keys para Push Notifications (generar con: npm run generate-vapid)
VAPID_PUBLIC_KEY=BJx...tu_public_key_aqui
VAPID_PRIVATE_KEY=abc...tu_private_key_aqui
VAPID_EMAIL=mailto:admin@sistema-rendiciones.com

# Configuración de Email (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=tu_email@gmail.com
SMTP_PASS=tu_app_password_de_gmail
SMTP_FROM=tu_email@gmail.com

# URL del Frontend (para enlaces en emails)
FRONTEND_URL=http://localhost:3000
```

---

## ✅ Checklist de Configuración

- [ ] Generar o copiar JWT_SECRET
- [ ] Generar VAPID keys (`npm run generate-vapid`)
- [ ] Configurar SMTP (Gmail, Outlook, etc.)
- [ ] Verificar credenciales de base de datos
- [ ] Copiar todo al archivo `.env`
- [ ] Ejecutar migraciones (`npm run migrate:001` y `npm run migrate:002`)
- [ ] Reiniciar servidores (`npm run dev`)

---

## 🔒 Recomendaciones de Seguridad

1. **Nunca compartas tu JWT_SECRET** - Es como la llave de tu casa
2. **No subas el .env a GitHub** - Ya está en .gitignore
3. **Usa contraseñas fuertes** - Especialmente para la base de datos
4. **Cambia las keys en producción** - No uses las mismas de desarrollo
5. **Mantén las keys seguras** - Guárdalas en un lugar seguro

---

¿Tienes alguna duda sobre cómo obtener algún dato específico? 🤔

