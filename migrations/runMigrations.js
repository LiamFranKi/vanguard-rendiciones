const fs = require('fs');
const path = require('path');
const pool = require('../database/config');

const schemaPath = path.join(__dirname, '../database/schema.sql');

async function runMigrations() {
  try {
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    // Dividir el schema en sentencias individuales
    const statements = schema
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log('Ejecutando migraciones...');
    
    for (const statement of statements) {
      if (statement) {
        try {
          await pool.query(statement);
          console.log('✓ Sentencia ejecutada correctamente');
        } catch (error) {
          // Ignorar errores de "already exists"
          if (!error.message.includes('already exists') && !error.message.includes('duplicate key')) {
            console.error('Error ejecutando sentencia:', error.message);
          }
        }
      }
    }
    
    console.log('Migraciones completadas exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('Error en las migraciones:', error);
    process.exit(1);
  }
}

runMigrations();

