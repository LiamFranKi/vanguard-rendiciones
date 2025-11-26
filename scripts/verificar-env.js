const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');

console.log('🔍 Verificando configuración...\n');

if (!fs.existsSync(envPath)) {
  console.log('❌ ERROR: No se encontró el archivo .env');
  console.log('💡 Crea un archivo .env en la raíz del proyecto con el siguiente contenido:\n');
  console.log(`DB_HOST=localhost
DB_PORT=5432
DB_NAME=rendiciones
DB_USER=postgres
DB_PASSWORD=tu_contraseña_aqui
JWT_SECRET=clave_secreta_segura
PORT=5000
NODE_ENV=development\n`);
  process.exit(1);
}

const envContent = fs.readFileSync(envPath, 'utf8');
const envVars = {};

// Leer variables de entorno mejorado
envContent.split(/\r?\n/).forEach(line => {
  const trimmed = line.trim();
  if (trimmed && !trimmed.startsWith('#')) {
    const equalIndex = trimmed.indexOf('=');
    if (equalIndex > 0) {
      const key = trimmed.substring(0, equalIndex).trim();
      const value = trimmed.substring(equalIndex + 1).trim();
      // Remover comillas si las tiene
      const cleanValue = value.replace(/^["']|["']$/g, '');
      envVars[key] = cleanValue;
    }
  }
});

console.log('✅ Archivo .env encontrado\n');
console.log('📋 Configuración actual:\n');

const required = {
  'DB_NAME': 'Nombre de la base de datos',
  'DB_USER': 'Usuario de PostgreSQL',
  'DB_HOST': 'Host de PostgreSQL',
  'DB_PORT': 'Puerto de PostgreSQL',
  'JWT_SECRET': 'JWT Secret',
  'PORT': 'Puerto del servidor'
};

let allOk = true;
const issues = [];

Object.keys(required).forEach(key => {
  const value = envVars[key];
  if (value) {
    if (key === 'DB_PASSWORD') {
      console.log(`   ✅ ${key}: ${value ? '***configurado***' : '❌ faltante'}`);
    } else {
      console.log(`   ✅ ${key}: ${value}`);
    }
  } else {
    console.log(`   ❌ ${key}: faltante`);
    allOk = false;
    issues.push(key);
  }
});

// Verificar DB_PASSWORD por separado
if (envVars.DB_PASSWORD) {
  console.log(`   ✅ DB_PASSWORD: ***configurado***`);
} else {
  console.log(`   ⚠️  DB_PASSWORD: (opcional si no tienes contraseña)`);
}

console.log('\n');

if (envVars.DB_NAME && envVars.DB_NAME !== 'rendiciones') {
  console.log(`ℹ️  Nombre de base de datos: "${envVars.DB_NAME}"`);
  console.log('   (Asegúrate de que coincida con el nombre real de tu base de datos)\n');
} else if (envVars.DB_NAME === 'rendiciones') {
  console.log('✅ Nombre de base de datos correcto: "rendiciones"\n');
}

if (!allOk) {
  console.log('❌ Faltan algunas configuraciones en el archivo .env\n');
  console.log('💡 El archivo .env debe tener este formato:\n');
  console.log(`DB_HOST=localhost
DB_PORT=5432
DB_NAME=rendiciones
DB_USER=postgres
DB_PASSWORD=tu_contraseña_aqui
JWT_SECRET=clave_secreta_segura
PORT=5000
NODE_ENV=development\n`);
  process.exit(1);
}

console.log('✅ Configuración completa!\n');
console.log('💡 Próximos pasos:');
console.log('   1. npm run migrate  (crear tablas)');
console.log('   2. npm run seed     (crear usuario admin)');
console.log('   3. npm run dev      (iniciar servidores)\n');
