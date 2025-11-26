const fs = require('fs');
const path = require('path');
const pool = require('../database/config');

const migrationPath = path.join(__dirname, '../database/migrations/001_add_contador_rol_and_rendicion_estado.sql');

async function runMigration() {
  try {
    const migration = fs.readFileSync(migrationPath, 'utf8');
    
    // Dividir el schema en sentencias individuales
    const statements = migration
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log('Ejecutando migración 001: Agregar rol contador y estado a rendiciones...');
    
    for (const statement of statements) {
      if (statement) {
        try {
          await pool.query(statement);
          console.log('✓ Sentencia ejecutada correctamente');
        } catch (error) {
          // Ignorar errores de "already exists" o "does not exist"
          if (!error.message.includes('already exists') && 
              !error.message.includes('does not exist') &&
              !error.message.includes('duplicate key')) {
            console.error('Error ejecutando sentencia:', error.message);
            console.error('Sentencia:', statement.substring(0, 100));
          } else {
            console.log('ℹ️  La sentencia ya fue ejecutada anteriormente o no aplica');
          }
        }
      }
    }
    
    console.log('✅ Migración 001 completada exitosamente');
    process.exit(0);
  } catch (error) {
    console.error('Error en la migración:', error);
    process.exit(1);
  }
}

runMigration();

