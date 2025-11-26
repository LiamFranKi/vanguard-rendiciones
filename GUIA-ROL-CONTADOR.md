# 📊 Guía: Rol Contador y Sistema de Estados

## ✅ Cambios Implementados

### 1. **Nuevo Rol: Contador**

- ✅ Agregado rol `contador` a la base de datos
- ✅ El administrador puede crear usuarios con rol contador
- ✅ El contador aparece en el listado de usuarios con badge amarillo

### 2. **Estados de Rendiciones**

- ✅ Las rendiciones ahora tienen estado: `pendiente` o `procesada`
- ✅ Al crear una rendición, queda automáticamente en estado `pendiente`
- ✅ El contador puede cambiar el estado a `procesada`

### 3. **Dashboard Mejorado**

**4 Cuadritos de Estadísticas:**
1. 📋 **Rendiciones** - Total de rendiciones
2. 💼 **Documentos** - Total de documentos
3. 📅 **Total del Mes Actual** - Suma del mes actual (ej: Total Junio)
4. 💰 **Total Rendido** - Suma de todas las rendiciones

**Para Contador y Admin:**
- ✅ Pestañas: "Rendiciones Pendientes" y "Rendiciones Procesadas"
- ✅ Pueden ver todas las rendiciones
- ✅ Pueden cambiar el estado (Pendiente ↔ Procesada)
- ✅ Badge visual para identificar el estado

### 4. **Funcionalidades del Contador**

- ✅ Ver todas las rendiciones (propias y de otros)
- ✅ Ver rendiciones pendientes
- ✅ Ver rendiciones procesadas
- ✅ Cambiar estado de rendiciones
- ✅ Generar reportes PDF/Excel
- ✅ Ver información de usuarios (igual que admin)

## 🗄️ Migración de Base de Datos

**Ejecutar la migración:**

```bash
npm run migrate:001
```

O manualmente en PostgreSQL:

```sql
-- Agregar rol contador
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
ALTER TABLE usuarios ADD CONSTRAINT usuarios_rol_check 
  CHECK (rol IN ('administrador', 'usuario', 'contador'));

-- Agregar estado a rendiciones
ALTER TABLE rendiciones ADD COLUMN IF NOT EXISTS estado VARCHAR(20) DEFAULT 'pendiente';
ALTER TABLE rendiciones ADD CONSTRAINT rendiciones_estado_check 
  CHECK (estado IN ('pendiente', 'procesada'));
CREATE INDEX IF NOT EXISTS idx_rendiciones_estado ON rendiciones(estado);
```

## 🔄 Flujo de Trabajo

### Usuario Normal:
1. Crea una rendición → Estado: **Pendiente**
2. Agrega documentos
3. Puede ver sus rendiciones
4. No puede cambiar el estado

### Contador:
1. Ve todas las rendiciones en estado **Pendiente**
2. Revisa los documentos
3. Genera reportes si necesita
4. Marca como **Procesada** cuando termina
5. Puede revertir a **Pendiente** si necesita

### Administrador:
- Puede hacer todo lo del contador
- Además gestiona usuarios

## 📊 Estadísticas del Dashboard

### Todos los Usuarios Ven:
- Total de Rendiciones
- Total de Documentos
- Total del Mes Actual
- Total Rendido General

### Contador y Admin Adicionalmente Ven:
- Lista de Rendiciones Pendientes
- Lista de Rendiciones Procesadas
- Pueden cambiar estados

## 🚀 Próximos Pasos

1. **Ejecutar migración:**
   ```bash
   npm run migrate:001
   ```

2. **Crear usuario contador:**
   - Ir a Usuarios (como admin)
   - Crear nuevo usuario
   - Seleccionar rol "Contador"

3. **Probar funcionalidades:**
   - Crear rendición como usuario normal
   - Verla en pendientes como contador
   - Cambiar estado a procesada

¡Todo listo para usar el sistema con el rol contador! 🎉

