const express = require('express');
const router = express.Router();
const pool = require('../database/config');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Configurar multer para subir firmas
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/firmas';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'firma-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  }
});

// Obtener todos los usuarios (solo admin)
router.get('/', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, dni, nombres, apellidos, email, rol, firma_url, activo, creado_en FROM usuarios ORDER BY creado_en DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener usuario actual (el que está autenticado)
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, dni, nombres, apellidos, email, rol, firma_url, activo, creado_en FROM usuarios WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error obteniendo usuario actual:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener un usuario por ID
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'SELECT id, dni, nombres, apellidos, email, rol, firma_url, activo, creado_en FROM usuarios WHERE id = $1',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    // Solo el admin o el mismo usuario puede ver sus datos completos
    if (req.user.rol !== 'administrador' && req.user.id !== id) {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error obteniendo usuario:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Crear usuario (solo admin)
router.post('/', authMiddleware, adminMiddleware, upload.single('firma'), async (req, res) => {
  try {
    const { dni, nombres, apellidos, email, rol, password } = req.body;

    if (!dni || !nombres || !apellidos) {
      return res.status(400).json({ message: 'DNI, nombres y apellidos son requeridos' });
    }

    // Verificar si el DNI ya existe
    const existingUser = await pool.query('SELECT id FROM usuarios WHERE dni = $1', [dni]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ message: 'Ya existe un usuario con este DNI' });
    }

    // La contraseña inicial es el DNI (según memoria)
    const hashedPassword = await bcrypt.hash(password || dni, 10);

    let firmaUrl = null;
    if (req.file) {
      firmaUrl = `/firmas/${req.file.filename}`;
    }

    const result = await pool.query(
      `INSERT INTO usuarios (dni, nombres, apellidos, email, password, rol, firma_url) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) 
       RETURNING id, dni, nombres, apellidos, email, rol, firma_url, activo`,
      [dni, nombres, apellidos, email || null, hashedPassword, rol || 'usuario', firmaUrl]
    );

    res.status(201).json({
      message: 'Usuario creado exitosamente',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error creando usuario:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Actualizar usuario
router.put('/:id', authMiddleware, upload.single('firma'), async (req, res) => {
  try {
    const { id } = req.params;
    const { nombres, apellidos, email, password, activo } = req.body;

    // Solo el admin puede actualizar cualquier usuario o el usuario puede actualizar su propio perfil
    if (req.user.rol !== 'administrador' && req.user.id !== id) {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    // Solo el admin puede cambiar el estado activo
    let updateQuery = 'UPDATE usuarios SET nombres = $1, apellidos = $2, email = $3';
    let queryParams = [nombres, apellidos, email || null];
    let paramIndex = 4;

    if (req.user.rol === 'administrador' && activo !== undefined) {
      updateQuery += `, activo = $${paramIndex}`;
      queryParams.push(activo);
      paramIndex++;
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery += `, password = $${paramIndex}`;
      queryParams.push(hashedPassword);
      paramIndex++;
    }

    // Si hay una nueva firma
    if (req.file) {
      // Eliminar firma anterior si existe
      const oldUser = await pool.query('SELECT firma_url FROM usuarios WHERE id = $1', [id]);
      if (oldUser.rows[0]?.firma_url) {
        const oldPath = path.join(__dirname, '..', oldUser.rows[0].firma_url);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }

      const firmaUrl = `/firmas/${req.file.filename}`;
      updateQuery += `, firma_url = $${paramIndex}`;
      queryParams.push(firmaUrl);
      paramIndex++;
    }

    updateQuery += ` WHERE id = $${paramIndex} RETURNING id, dni, nombres, apellidos, email, rol, firma_url, activo`;
    queryParams.push(id);

    const result = await pool.query(updateQuery, queryParams);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.json({
      message: 'Usuario actualizado exitosamente',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Eliminar usuario (solo admin)
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // No permitir eliminar a sí mismo
    if (req.user.id === id) {
      return res.status(400).json({ message: 'No puedes eliminarte a ti mismo' });
    }

    const result = await pool.query('DELETE FROM usuarios WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    res.json({ message: 'Usuario eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;

