const pool = require('./config');
const bcrypt = require('bcryptjs');

async function seed() {
  try {
    console.log('Insertando usuario administrador por defecto...');
    
    // Hash de la contraseña "12345678"
    const hashedPassword = await bcrypt.hash('12345678', 10);
    
    const result = await pool.query(
      `INSERT INTO usuarios (dni, nombres, apellidos, password, rol) 
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (dni) DO UPDATE 
       SET password = $4, rol = $5
       RETURNING id, dni, nombres, rol`,
      ['12345678', 'Administrador', 'Sistema', hashedPassword, 'administrador']
    );

    console.log('✓ Usuario administrador creado/actualizado:', result.rows[0]);
    process.exit(0);
  } catch (error) {
    console.error('Error en seed:', error);
    process.exit(1);
  }
}

seed();

