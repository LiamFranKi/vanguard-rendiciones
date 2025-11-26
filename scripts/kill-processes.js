const { exec } = require('child_process');
const os = require('os');

const platform = os.platform();

console.log('🛑 Deteniendo servidores...\n');

if (platform === 'win32') {
  // Windows - usar taskkill
  console.log('Buscando procesos en puertos 5000 y 3000...\n');
  
  let processesKilled = 0;
  const totalPorts = 2;
  
  const killProcessOnPort = (port, name) => {
    return new Promise((resolve) => {
      exec(`netstat -ano | findstr :${port}`, (error, stdout) => {
        if (stdout) {
          const lines = stdout.trim().split('\r\n');
          const pids = new Set();
          
          lines.forEach(line => {
            const parts = line.trim().split(/\s+/);
            const pid = parts[parts.length - 1];
            if (pid && !isNaN(pid)) {
              pids.add(pid);
            }
          });
          
          if (pids.size > 0) {
            pids.forEach(pid => {
              exec(`taskkill /F /PID ${pid} 2>nul`, (err) => {
                if (!err) {
                  console.log(`✅ ${name} (PID: ${pid}) detenido`);
                  processesKilled++;
                }
                if (processesKilled === pids.size) {
                  resolve();
                }
              });
            });
          } else {
            resolve();
          }
        } else {
          console.log(`ℹ️  No se encontró proceso en puerto ${port} (${name})`);
          resolve();
        }
      });
    });
  };
  
  // Detener procesos en paralelo
  Promise.all([
    killProcessOnPort(5000, 'Backend (puerto 5000)'),
    killProcessOnPort(3000, 'Frontend (puerto 3000)')
  ]).then(() => {
    setTimeout(() => {
      console.log('\n✅ Proceso completado');
      process.exit(0);
    }, 500);
  });
  
} else {
  // Linux/Mac - usar lsof y kill
  console.log('Deteniendo procesos en Linux/Mac...\n');
  
  const killProcessOnPort = (port, name) => {
    return new Promise((resolve) => {
      exec(`lsof -ti:${port} 2>/dev/null | xargs kill -9 2>/dev/null`, (error) => {
        if (!error) {
          console.log(`✅ ${name} detenido`);
        } else {
          console.log(`ℹ️  No se encontró proceso en puerto ${port} (${name})`);
        }
        resolve();
      });
    });
  };
  
  Promise.all([
    killProcessOnPort(5000, 'Backend (puerto 5000)'),
    killProcessOnPort(3000, 'Frontend (puerto 3000)')
  ]).then(() => {
    setTimeout(() => {
      console.log('\n✅ Proceso completado');
      process.exit(0);
    }, 500);
  });
}
