const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'sistema_rendiciones',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000, // Aumentado a 10 segundos
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

pool.on('error', (err) => {
  console.error('Error inesperado en el cliente PostgreSQL:', err);
});

// Función para probar la conexión (ejecutada de forma asíncrona, no bloqueante)
setTimeout(async () => {
  try {
    const result = await pool.query('SELECT NOW()');
    console.log('✅ Conexión a PostgreSQL establecida:', result.rows[0].now);
  } catch (err) {
    console.log('⚠️  PostgreSQL aún no está listo. La conexión se establecerá cuando sea necesaria.');
  }
}, 2000); // Esperar 2 segundos antes de intentar conectar

module.exports = pool;

