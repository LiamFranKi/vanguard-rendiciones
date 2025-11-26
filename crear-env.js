const fs = require('fs');
const readline = require('readline');
const crypto = require('crypto');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('═══════════════════════════════════════════════════');
console.log('  Configuración del archivo .env');
console.log('═══════════════════════════════════════════════════\n');

const questions = [
  {
    key: 'DB_HOST',
    question: 'Host de PostgreSQL (Enter para localhost): ',
    default: 'localhost'
  },
  {
    key: 'DB_PORT',
    question: 'Puerto de PostgreSQL (Enter para 5432): ',
    default: '5432'
  },
  {
    key: 'DB_NAME',
    question: 'Nombre de la base de datos (Enter para rendiciones): ',
    default: 'rendiciones'
  },
  {
    key: 'DB_USER',
    question: 'Usuario de PostgreSQL (Enter para postgres): ',
    default: 'postgres'
  },
  {
    key: 'DB_PASSWORD',
    question: 'Contraseña de PostgreSQL: ',
    default: '',
    sensitive: true
  },
  {
    key: 'PORT',
    question: 'Puerto del servidor backend (Enter para 5000): ',
    default: '5000'
  }
];

const answers = {};

function askQuestion(index) {
  if (index >= questions.length) {
    // Generar JWT_SECRET automático
    const jwtSecret = crypto.randomBytes(32).toString('hex');
    
    // Crear contenido del .env
    const envContent = `# Base de datos PostgreSQL
DB_HOST=${answers.DB_HOST || questions[0].default}
DB_PORT=${answers.DB_PORT || questions[1].default}
DB_NAME=${answers.DB_NAME || questions[2].default}
DB_USER=${answers.DB_USER || questions[3].default}
DB_PASSWORD=${answers.DB_PASSWORD || ''}

# JWT Secret (generado automáticamente)
JWT_SECRET=${jwtSecret}

# Puerto del servidor
PORT=${answers.PORT || questions[5].default}

# Entorno
NODE_ENV=development
`;

    // Escribir archivo .env
    fs.writeFileSync('.env', envContent);
    
    console.log('\n✅ Archivo .env creado exitosamente!');
    console.log('\n📋 Resumen de configuración:');
    console.log(`   - Base de datos: ${answers.DB_NAME || questions[2].default}`);
    console.log(`   - Usuario: ${answers.DB_USER || questions[3].default}`);
    console.log(`   - Puerto backend: ${answers.PORT || questions[5].default}`);
    console.log(`   - JWT Secret: Generado automáticamente`);
    console.log('\n✅ Puedes continuar con: npm run migrate');
    
    rl.close();
    return;
  }

  const q = questions[index];
  rl.question(q.question, (answer) => {
    answers[q.key] = answer || q.default;
    askQuestion(index + 1);
  });
}

// Iniciar preguntas
askQuestion(0);

