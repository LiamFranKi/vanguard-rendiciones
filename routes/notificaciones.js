const express = require('express');
const router = express.Router();
const pool = require('../database/config');
const { authMiddleware } = require('../middleware/auth');
const { 
  enviarNotificacionPush, 
  guardarNotificacion,
  vapidPublicKey 
} = require('../utils/notifications');

// Obtener VAPID public key para el frontend
router.get('/vapid-public-key', (req, res) => {
  if (!vapidPublicKey) {
    return res.status(500).json({ 
      message: 'VAPID keys no configuradas. Configure VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY en el .env' 
    });
  }
  res.json({ publicKey: vapidPublicKey });
});

// Suscribirse a notificaciones push
router.post('/subscribe', authMiddleware, async (req, res) => {
  try {
    const { endpoint, keys } = req.body;

    if (!endpoint || !keys) {
      return res.status(400).json({ message: 'Endpoint y keys son requeridos' });
    }

    // Verificar si ya existe esta suscripción
    const existing = await pool.query(
      'SELECT id FROM push_subscriptions WHERE endpoint = $1',
      [endpoint]
    );

    if (existing.rows.length > 0) {
      // Actualizar suscripción existente
      await pool.query(
        `UPDATE push_subscriptions 
         SET keys = $1, usuario_id = $2, actualizado_en = CURRENT_TIMESTAMP
         WHERE endpoint = $3`,
        [JSON.stringify(keys), req.user.id, endpoint]
      );
    } else {
      // Crear nueva suscripción
      await pool.query(
        `INSERT INTO push_subscriptions (usuario_id, endpoint, keys)
         VALUES ($1, $2, $3)`,
        [req.user.id, endpoint, JSON.stringify(keys)]
      );
    }

    res.json({ message: 'Suscripción guardada exitosamente' });
  } catch (error) {
    console.error('Error guardando suscripción:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Desuscribirse de notificaciones push
router.post('/unsubscribe', authMiddleware, async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({ message: 'Endpoint es requerido' });
    }

    await pool.query(
      'DELETE FROM push_subscriptions WHERE endpoint = $1 AND usuario_id = $2',
      [endpoint, req.user.id]
    );

    res.json({ message: 'Desuscripción exitosa' });
  } catch (error) {
    console.error('Error eliminando suscripción:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener notificaciones del usuario
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { leida, limite = 50 } = req.query;

    let query = `
      SELECT id, tipo, titulo, mensaje, leida, link, relacion_id, creado_en
      FROM notificaciones
      WHERE usuario_id = $1
    `;
    const params = [req.user.id];

    if (leida !== undefined) {
      query += ` AND leida = $2`;
      params.push(leida === 'true');
    }

    query += ` ORDER BY creado_en DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limite));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo notificaciones:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Marcar notificación como leída
router.patch('/:id/leer', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      'UPDATE notificaciones SET leida = true WHERE id = $1 AND usuario_id = $2',
      [id, req.user.id]
    );

    res.json({ message: 'Notificación marcada como leída' });
  } catch (error) {
    console.error('Error marcando notificación:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Marcar todas las notificaciones como leídas
router.patch('/leer-todas', authMiddleware, async (req, res) => {
  try {
    await pool.query(
      'UPDATE notificaciones SET leida = true WHERE usuario_id = $1 AND leida = false',
      [req.user.id]
    );

    res.json({ message: 'Todas las notificaciones marcadas como leídas' });
  } catch (error) {
    console.error('Error marcando notificaciones:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener conteo de notificaciones no leídas
router.get('/contador', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*) as total FROM notificaciones WHERE usuario_id = $1 AND leida = false',
      [req.user.id]
    );

    res.json({ total: parseInt(result.rows[0].total) });
  } catch (error) {
    console.error('Error obteniendo contador:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;

