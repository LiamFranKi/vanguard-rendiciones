# 📦 Guía Paso a Paso: Exportar Base de Datos desde pgAdmin4

## 🎯 Objetivo
Exportar la base de datos completa (schema + datos) desde pgAdmin4 para tener un respaldo y poder compartirlo.

---

## 📋 PASO 1: Abrir pgAdmin4

1. Abre **pgAdmin4** desde tu sistema
2. Conecta a tu servidor PostgreSQL (si aún no estás conectado)
3. Expande el servidor en el panel izquierdo

---

## 📋 PASO 2: Localizar la Base de Datos

1. En el panel izquierdo, expande **Databases**
2. Busca y haz clic derecho sobre la base de datos: **`sistema_rendiciones`**
   - Si tu base de datos tiene otro nombre, busca ese nombre

---

## 📋 PASO 3: Exportar la Base de Datos Completa

### Opción A: Exportar con Backup (Recomendado - Incluye TODOS los datos)

1. **Clic derecho** sobre `sistema_rendiciones`
2. Selecciona **Backup...**

3. En la ventana que se abre:
   
   **Pestaña "General":**
   - **Filename/Path**: 
     - Haz clic en el botón de carpeta (📁) a la derecha
     - Selecciona donde guardar el archivo
     - Nombre sugerido: `sistema_rendiciones_backup_YYYY-MM-DD.sql`
     - Ejemplo: `sistema_rendiciones_backup_2025-01-15.sql`
   
   - **Format**: Selecciona **Plain** (texto plano SQL)
   - **Encoding**: Deja **UTF8** (por defecto)

   **Pestaña "Data/Objects":**
   - ✅ Marca **Pre-data**
   - ✅ Marca **Data**
   - ✅ Marca **Post-data**
   - ✅ Marca **Blobs** (si tienes imágenes almacenadas en la BD, aunque probablemente no)
   
   **Pestaña "Options":**
   - ✅ Marca **Include CREATE DATABASE statement**
   - ✅ Marca **Include DROP DATABASE statement**
   - ✅ Marca **Owner**
   - ✅ Marca **Privilege**
   - ✅ Marca **Tables**
   - ✅ Marca **Functions**
   - ✅ Marca **Triggers**
   - ✅ Marca **Indexes**
   - ✅ Marca **Only data** - **NO marcar esta opción** (queremos schema + datos)
   
   **Otras opciones importantes:**
   - **Verbose messages**: Puedes marcar para más información
   - **No owner**: **NO marcar** (queremos mantener los owners)
   - **No privileges**: **NO marcar** (queremos mantener los privilegios)

4. Haz clic en **Backup**

5. Espera a que termine el proceso (verás una barra de progreso)

6. Verifica que se creó el archivo `.sql` en la ubicación que elegiste

---

### Opción B: Exportar Solo el Schema (Sin datos)

Si solo quieres el schema sin datos:

1. Clic derecho sobre `sistema_rendiciones`
2. Selecciona **Backup...**
3. En **Data/Objects**, marca solo:
   - ✅ **Pre-data**
   - ✅ **Post-data**
   - ❌ **NO marques Data**

---

## 📋 PASO 4: Verificar el Archivo Exportado

1. Abre el archivo `.sql` con un editor de texto (Notepad++, VS Code, etc.)
2. Verifica que incluya:
   - ✅ Comandos CREATE TABLE
   - ✅ Comandos INSERT INTO (datos)
   - ✅ Índices
   - ✅ Triggers
   - ✅ Funciones

---

## 📋 PASO 5: Guardar el Archivo en el Proyecto (Opcional)

Si quieres incluir el backup en tu proyecto:

1. Crea una carpeta `database/backups/` si no existe
2. Copia el archivo SQL ahí
3. **IMPORTANTE**: El archivo puede contener datos sensibles, así que:
   - Si tiene datos reales, **NO lo subas a GitHub**
   - Si solo tiene datos de prueba, puedes incluirlo
   - Mejor práctica: Crear un backup de ejemplo sin datos sensibles

---

## 🔍 Verificación Rápida del Contenido

Abre el archivo SQL y verifica que tiene algo como:

```sql
-- PostgreSQL database dump
-- 
-- Dumped from database version 14.x
-- ...

-- CREATE DATABASE ...

CREATE TABLE usuarios (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ...
);

INSERT INTO usuarios (id, dni, nombres, ...) VALUES (...);
INSERT INTO usuarios (id, dni, nombres, ...) VALUES (...);

CREATE TABLE rendiciones (...);
INSERT INTO rendiciones (...) VALUES (...);

-- etc.
```

---

## ✅ Checklist de Exportación

- [ ] Base de datos localizada en pgAdmin4
- [ ] Backup creado con formato Plain (SQL)
- [ ] Incluye Pre-data, Data, Post-data
- [ ] Incluye CREATE DATABASE statement
- [ ] Archivo guardado en ubicación segura
- [ ] Archivo verificado (contiene tablas y datos)

---

## 🚨 Notas Importantes

1. **Tamaño del archivo**: Si tienes muchas imágenes en `uploads/`, el archivo puede ser grande
2. **Datos sensibles**: Si el backup contiene datos reales de usuarios, mantenlo seguro
3. **Versionado**: Considera agregar la fecha al nombre del archivo
4. **Comprimir**: Si el archivo es muy grande, puedes comprimirlo con ZIP antes de guardarlo

---

## 📁 Ubicación Recomendada

```
sistema-rendiciones/
├── database/
│   ├── schema.sql          (solo estructura)
│   ├── migrations/         (migraciones)
│   └── backups/            (backups completos - NO en git)
│       └── sistema_rendiciones_backup_2025-01-15.sql
```

---

## 🎯 Siguiente Paso

Una vez exportado el backup, podremos proceder a subir todo el proyecto a GitHub siguiendo la guía correspondiente.

