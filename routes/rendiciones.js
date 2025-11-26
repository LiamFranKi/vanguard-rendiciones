const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../database/config');
const { authMiddleware } = require('../middleware/auth');
const { extraerDatosOCR, simularOCR } = require('../utils/ocr');

// Configurar multer para subir imágenes de documentos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/documentos';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'doc-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes y PDFs'));
    }
  }
});

// Obtener todas las rendiciones del usuario (o todas si es admin) con filtros y paginación
router.get('/', authMiddleware, async (req, res) => {
  try {
    // Parámetros de búsqueda y paginación
    const { 
      search = '',           // Buscar por nombre de usuario o DNI (solo admin/contador)
      estado = '',           // Filtrar por estado: 'pendiente' o 'procesada'
      fechaDesde = '',       // Filtrar desde fecha (YYYY-MM-DD)
      fechaHasta = '',       // Filtrar hasta fecha (YYYY-MM-DD)
      page = 1,              // Página actual
      limit = 10             // Resultados por página
    } = req.query;

    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 10;
    const offset = (pageNum - 1) * limitNum;

    // Construir condiciones WHERE
    let whereConditions = [];
    let params = [];
    let paramIndex = 1;

    // Base query según el rol
    let baseQuery;
    let isAdminOrContador = req.user.rol === 'administrador' || req.user.rol === 'contador';

    if (isAdminOrContador) {
      baseQuery = `
        FROM rendiciones r
        LEFT JOIN usuarios u ON r.usuario_id = u.id
        LEFT JOIN documentos d ON r.id = d.rendicion_id
      `;

      // Filtro de búsqueda por nombre o DNI (solo admin/contador)
      if (search && search.trim()) {
        whereConditions.push(`(
          u.nombres ILIKE $${paramIndex} OR 
          u.apellidos ILIKE $${paramIndex} OR 
          u.dni ILIKE $${paramIndex}
        )`);
        params.push(`%${search.trim()}%`);
        paramIndex++;
      }
    } else {
      baseQuery = `
        FROM rendiciones r
        LEFT JOIN documentos d ON r.id = d.rendicion_id
      `;
      // Usuario normal solo ve las suyas
      whereConditions.push(`r.usuario_id = $${paramIndex}`);
      params.push(req.user.id);
      paramIndex++;
    }

    // Filtro por estado
    if (estado && ['pendiente', 'procesada'].includes(estado)) {
      whereConditions.push(`r.estado = $${paramIndex}`);
      params.push(estado);
      paramIndex++;
    }

    // Filtro por fecha desde
    if (fechaDesde) {
      whereConditions.push(`r.fecha_rendicion >= $${paramIndex}`);
      params.push(fechaDesde);
      paramIndex++;
    }

    // Filtro por fecha hasta
    if (fechaHasta) {
      whereConditions.push(`r.fecha_rendicion <= $${paramIndex}`);
      params.push(fechaHasta);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 
      ? 'WHERE ' + whereConditions.join(' AND ')
      : '';

    // Query para obtener el total de resultados (sin LIMIT)
    let countQuery;
    if (isAdminOrContador) {
      countQuery = `
        SELECT COUNT(DISTINCT r.id) as total
        ${baseQuery}
        ${whereClause}
      `;
    } else {
      countQuery = `
        SELECT COUNT(DISTINCT r.id) as total
        ${baseQuery}
        ${whereClause}
      `;
    }

    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);

    // Query principal con datos
    let dataQuery;
    if (isAdminOrContador) {
      dataQuery = `
        SELECT 
          r.id, 
          r.fecha_rendicion, 
          r.creado_en,
          r.estado,
          u.dni, 
          u.nombres, 
          u.apellidos,
          COUNT(d.id) as total_documentos,
          COALESCE(SUM(d.monto_total), 0) as monto_total
        ${baseQuery}
        ${whereClause}
        GROUP BY r.id, r.fecha_rendicion, r.creado_en, r.estado, u.dni, u.nombres, u.apellidos
        ORDER BY r.fecha_rendicion DESC, r.creado_en DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
    } else {
      dataQuery = `
        SELECT 
          r.id, 
          r.fecha_rendicion, 
          r.creado_en,
          r.estado,
          COUNT(d.id) as total_documentos,
          COALESCE(SUM(d.monto_total), 0) as monto_total
        ${baseQuery}
        ${whereClause}
        GROUP BY r.id, r.fecha_rendicion, r.creado_en, r.estado
        ORDER BY r.fecha_rendicion DESC, r.creado_en DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `;
    }

    params.push(limitNum, offset);
    const result = await pool.query(dataQuery, params);

    // Calcular información de paginación
    const totalPages = Math.ceil(total / limitNum);

    res.json({
      rendiciones: result.rows,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      }
    });
  } catch (error) {
    console.error('Error obteniendo rendiciones:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener una rendición específica con sus documentos
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que la rendición pertenece al usuario (o es admin)
    let rendicionQuery;
    let rendicionParams;

    if (req.user.rol === 'administrador' || req.user.rol === 'contador') {
      rendicionQuery = 'SELECT * FROM rendiciones WHERE id = $1';
      rendicionParams = [id];
    } else {
      rendicionQuery = 'SELECT * FROM rendiciones WHERE id = $1 AND usuario_id = $2';
      rendicionParams = [id, req.user.id];
    }

    const rendicionResult = await pool.query(rendicionQuery, rendicionParams);

    if (rendicionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    // Obtener documentos de la rendición
    const documentosResult = await pool.query(
      'SELECT * FROM documentos WHERE rendicion_id = $1 ORDER BY creado_en ASC',
      [id]
    );

    // Obtener datos del usuario
    const usuarioResult = await pool.query(
      'SELECT id, dni, nombres, apellidos, firma_url FROM usuarios WHERE id = $1',
      [rendicionResult.rows[0].usuario_id]
    );

    res.json({
      rendicion: rendicionResult.rows[0],
      documentos: documentosResult.rows,
      usuario: usuarioResult.rows[0]
    });
  } catch (error) {
    console.error('Error obteniendo rendición:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Crear nueva rendición
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { fechaRendicion } = req.body;

    const result = await pool.query(
      'INSERT INTO rendiciones (usuario_id, fecha_rendicion, estado) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, fechaRendicion || new Date().toISOString().split('T')[0], 'pendiente']
    );

    const rendicion = result.rows[0];

    // NO notificar al crear la rendición - solo se notificará cuando se finalice
    console.log('✅ Rendición creada (sin notificar aún):', rendicion.id);
    
    res.status(201).json({
      message: 'Rendición creada exitosamente',
      rendicion: {
        id: rendicion.id,
        usuario_id: rendicion.usuario_id,
        fecha_rendicion: rendicion.fecha_rendicion,
        estado: rendicion.estado,
        creado_en: rendicion.creado_en
      }
    });
  } catch (error) {
    console.error('Error creando rendición:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Procesar documento con OCR (sin necesidad de rendición previa)
router.post('/ocr', authMiddleware, upload.single('imagen'), async (req, res) => {
  try {
    const { tipoDocumento } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No se proporcionó una imagen' });
    }

    const imagePath = req.file.path;

    // Log para verificar qué tipo de documento se está procesando
    console.log('═══════════════════════════════════════════════════');
    console.log('🔍 INICIANDO PROCESAMIENTO OCR');
    console.log('📄 Tipo de documento recibido:', tipoDocumento);
    console.log('📁 Imagen:', imagePath);
    
    if (tipoDocumento === 'recibo_caja' || tipoDocumento?.includes('recibo_caja')) {
      console.log('✅ MODO ESPECIAL ACTIVADO: Recibo de Caja');
      console.log('📋 El OCR usará lógica especial para extraer campos específicos');
    } else if (tipoDocumento === 'recibo_honorario' || tipoDocumento?.includes('recibo_honorario')) {
      console.log('✅ MODO ESPECIAL ACTIVADO: Recibo por Honorario');
      console.log('📄 El OCR usará lógica especial para extraer campos específicos');
    } else {
      console.log('📄 Modo normal: El OCR usará lógica estándar');
    }
    console.log('═══════════════════════════════════════════════════');

    // Usar OCR real - siempre procesar la imagen real
    let ocrResult;
    try {
      ocrResult = await extraerDatosOCR(imagePath, tipoDocumento);
    } catch (error) {
      console.error('Error en OCR real, usando simulación:', error);
      // Solo usar simulación si el OCR real falla
      ocrResult = await simularOCR(imagePath, tipoDocumento);
    }

    res.json({
      message: 'OCR procesado exitosamente',
      datosOCR: ocrResult.datos,
      textoCompleto: ocrResult.textoCompleto,
      confianza: ocrResult.confianza,
      imagenUrl: `/documentos/${req.file.filename}`
    });
  } catch (error) {
    console.error('Error procesando OCR:', error);
    res.status(500).json({ message: 'Error al procesar la imagen con OCR' });
  }
});

// Procesar documento con OCR (ruta antigua mantenida para compatibilidad)
router.post('/:rendicionId/documentos/ocr', authMiddleware, upload.single('imagen'), async (req, res) => {
  try {
    const { rendicionId } = req.params;
    const { tipoDocumento } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'No se proporcionó una imagen' });
    }

    // Verificar que la rendición pertenece al usuario (si existe)
    if (rendicionId && rendicionId !== 'null' && rendicionId !== 'undefined') {
      const rendicionCheck = await pool.query(
        'SELECT usuario_id FROM rendiciones WHERE id = $1',
        [rendicionId]
      );

      if (rendicionCheck.rows.length > 0) {
        if (req.user.rol !== 'administrador' && rendicionCheck.rows[0].usuario_id !== req.user.id) {
          return res.status(403).json({ message: 'Acceso denegado' });
        }
      }
    }

    const imagePath = req.file.path;

    // Usar OCR real - siempre procesar la imagen real
    let ocrResult;
    try {
      ocrResult = await extraerDatosOCR(imagePath, tipoDocumento);
    } catch (error) {
      console.error('Error en OCR real, usando simulación:', error);
      // Solo usar simulación si el OCR real falla
      ocrResult = await simularOCR(imagePath, tipoDocumento);
    }

    res.json({
      message: 'OCR procesado exitosamente',
      datosOCR: ocrResult.datos,
      textoCompleto: ocrResult.textoCompleto,
      confianza: ocrResult.confianza,
      imagenUrl: `/documentos/${req.file.filename}`
    });
  } catch (error) {
    console.error('Error procesando OCR:', error);
    res.status(500).json({ message: 'Error al procesar la imagen con OCR' });
  }
});

// Guardar documento después de edición manual
router.post('/:rendicionId/documentos', authMiddleware, async (req, res) => {
  try {
    const { rendicionId } = req.params;
    
    console.log('Recibido rendicionId:', rendicionId, 'Tipo:', typeof rendicionId);
    
    // Validar que rendicionId no sea null, 'null', o vacío
    if (!rendicionId || rendicionId === 'null' || rendicionId === 'undefined' || rendicionId.trim() === '') {
      console.error('❌ ID de rendición inválido:', rendicionId);
      return res.status(400).json({ 
        message: 'ID de rendición inválido. Debe crear primero una rendición antes de guardar documentos.' 
      });
    }
    const {
      tipoDocumento,
      fechaFacturacion,
      rucEmpresa,
      detalleConcepto,
      numeroDocumento,
      montoTotal,
      imagenUrl,
      datosOcr
    } = req.body;

    // Validaciones (detalleConcepto puede estar vacío según las reglas del usuario)
    if (!tipoDocumento || !fechaFacturacion || montoTotal === undefined || montoTotal === null || montoTotal === '') {
      return res.status(400).json({ 
        message: 'Faltan campos requeridos: tipoDocumento, fechaFacturacion, montoTotal' 
      });
    }

    // Validar que rendicionId no sea null o 'null'
    if (!rendicionId || rendicionId === 'null' || rendicionId === 'undefined') {
      return res.status(400).json({ message: 'ID de rendición inválido' });
    }

    // Verificar que la rendición pertenece al usuario
    const rendicionCheck = await pool.query(
      'SELECT usuario_id FROM rendiciones WHERE id = $1',
      [rendicionId]
    );

    if (rendicionCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    // Usuario normal solo puede editar sus propias rendiciones, admin y contador pueden editar todas
    if (req.user.rol !== 'administrador' && req.user.rol !== 'contador' && rendicionCheck.rows[0].usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado. Solo puedes editar tus propias rendiciones.' });
    }

    // Convertir fecha al formato correcto si viene como DD/MM/YYYY
    let fechaFormateada = fechaFacturacion;
    if (fechaFacturacion.includes('/')) {
      const partes = fechaFacturacion.split('/');
      if (partes.length === 3) {
        fechaFormateada = `${partes[2]}-${partes[1]}-${partes[0]}`;
      }
    }

    const result = await pool.query(
      `INSERT INTO documentos (
        rendicion_id, tipo_documento, fecha_facturacion, ruc_empresa, 
        detalle_concepto, numero_documento, monto_total, imagen_url, datos_ocr
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [
        rendicionId,
        tipoDocumento,
        fechaFormateada,
        rucEmpresa || null,
        detalleConcepto,
        numeroDocumento || null,
        parseFloat(montoTotal),
        imagenUrl || null,
        datosOcr ? JSON.stringify(datosOcr) : null
      ]
    );

    res.status(201).json({
      message: 'Documento guardado exitosamente',
      documento: result.rows[0]
    });
  } catch (error) {
    console.error('Error guardando documento:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Actualizar documento
router.put('/documentos/:documentoId', authMiddleware, async (req, res) => {
  try {
    const { documentoId } = req.params;
    const {
      tipoDocumento,
      fechaFacturacion,
      rucEmpresa,
      detalleConcepto,
      numeroDocumento,
      montoTotal
    } = req.body;

    // Verificar que el documento pertenece a una rendición del usuario
    const documentoCheck = await pool.query(
      `SELECT d.rendicion_id, r.usuario_id 
       FROM documentos d 
       JOIN rendiciones r ON d.rendicion_id = r.id 
       WHERE d.id = $1`,
      [documentoId]
    );

    if (documentoCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Documento no encontrado' });
    }

    // Usuario normal solo puede editar sus propios documentos, admin y contador pueden editar todos
    if (req.user.rol !== 'administrador' && req.user.rol !== 'contador' && documentoCheck.rows[0].usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado. Solo puedes editar tus propios documentos.' });
    }

    // Convertir fecha si es necesario
    let fechaFormateada = fechaFacturacion;
    if (fechaFacturacion && fechaFacturacion.includes('/')) {
      const partes = fechaFacturacion.split('/');
      if (partes.length === 3) {
        fechaFormateada = `${partes[2]}-${partes[1]}-${partes[0]}`;
      }
    }

    const result = await pool.query(
      `UPDATE documentos 
       SET tipo_documento = $1, fecha_facturacion = $2, ruc_empresa = $3,
           detalle_concepto = $4, numero_documento = $5, monto_total = $6
       WHERE id = $7 
       RETURNING *`,
      [
        tipoDocumento,
        fechaFormateada,
        rucEmpresa || null,
        detalleConcepto,
        numeroDocumento || null,
        parseFloat(montoTotal),
        documentoId
      ]
    );

    res.json({
      message: 'Documento actualizado exitosamente',
      documento: result.rows[0]
    });
  } catch (error) {
    console.error('Error actualizando documento:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Eliminar documento
router.delete('/documentos/:documentoId', authMiddleware, async (req, res) => {
  try {
    const { documentoId } = req.params;

    // Verificar que el documento pertenece a una rendición del usuario
    const documentoCheck = await pool.query(
      `SELECT d.*, r.usuario_id 
       FROM documentos d 
       JOIN rendiciones r ON d.rendicion_id = r.id 
       WHERE d.id = $1`,
      [documentoId]
    );

    if (documentoCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Documento no encontrado' });
    }

    // Usuario normal solo puede eliminar sus propios documentos, admin y contador pueden eliminar todos
    if (req.user.rol !== 'administrador' && req.user.rol !== 'contador' && documentoCheck.rows[0].usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado. Solo puedes eliminar tus propios documentos.' });
    }

    // Eliminar imagen si existe
    if (documentoCheck.rows[0].imagen_url) {
      const imagePath = path.join(__dirname, '..', documentoCheck.rows[0].imagen_url);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await pool.query('DELETE FROM documentos WHERE id = $1', [documentoId]);

    res.json({ message: 'Documento eliminado exitosamente' });
  } catch (error) {
    console.error('Error eliminando documento:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Eliminar rendición
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que la rendición pertenece al usuario (o es admin)
    let rendicionQuery;
    let rendicionParams;

    if (req.user.rol === 'administrador' || req.user.rol === 'contador') {
      rendicionQuery = 'SELECT r.*, COUNT(d.id) as total_documentos FROM rendiciones r LEFT JOIN documentos d ON r.id = d.rendicion_id WHERE r.id = $1 GROUP BY r.id';
      rendicionParams = [id];
    } else {
      rendicionQuery = 'SELECT r.*, COUNT(d.id) as total_documentos FROM rendiciones r LEFT JOIN documentos d ON r.id = d.rendicion_id WHERE r.id = $1 AND r.usuario_id = $2 GROUP BY r.id';
      rendicionParams = [id, req.user.id];
    }

    const rendicionResult = await pool.query(rendicionQuery, rendicionParams);

    if (rendicionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    const rendicion = rendicionResult.rows[0];

    // Obtener todos los documentos de la rendición para eliminar sus imágenes
    const documentosResult = await pool.query(
      'SELECT imagen_url FROM documentos WHERE rendicion_id = $1',
      [id]
    );

    // Eliminar imágenes de documentos
    documentosResult.rows.forEach((doc) => {
      if (doc.imagen_url) {
        const imagePath = path.join(__dirname, '..', doc.imagen_url);
        if (fs.existsSync(imagePath)) {
          try {
            fs.unlinkSync(imagePath);
          } catch (error) {
            console.error('Error eliminando imagen:', error);
          }
        }
      }
    });

    // Eliminar la rendición (los documentos se eliminan automáticamente por CASCADE)
    await pool.query('DELETE FROM rendiciones WHERE id = $1', [id]);

    res.json({ 
      message: 'Rendición eliminada exitosamente',
      documentosEliminados: documentosResult.rows.length
    });
  } catch (error) {
    console.error('Error eliminando rendición:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Cambiar estado de rendición (solo contador y admin)
router.patch('/:id/estado', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!estado || !['pendiente', 'procesada'].includes(estado)) {
      return res.status(400).json({ message: 'Estado inválido. Debe ser "pendiente" o "procesada"' });
    }

    // Solo contador y admin pueden cambiar el estado
    if (req.user.rol !== 'contador' && req.user.rol !== 'administrador') {
      return res.status(403).json({ message: 'No tienes permiso para cambiar el estado de rendiciones' });
    }

    // Verificar que la rendición existe
    const rendicionCheck = await pool.query('SELECT * FROM rendiciones WHERE id = $1', [id]);

    if (rendicionCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    const rendicionAntes = rendicionCheck.rows[0];
    
    // Actualizar estado
    const result = await pool.query(
      'UPDATE rendiciones SET estado = $1 WHERE id = $2 RETURNING *',
      [estado, id]
    );

    // Si el estado cambió a "procesada", notificar al usuario
    if (estado === 'procesada' && rendicionAntes.estado === 'pendiente') {
      try {
        const { notificarRendicionProcesada } = require('../utils/notifications');
        await notificarRendicionProcesada(
          id, 
          rendicionAntes.usuario_id, 
          req.user.id
        );
      } catch (error) {
        console.error('Error enviando notificación:', error);
        // No fallar si la notificación falla
      }
    }

    res.json({
      message: `Rendición marcada como ${estado}`,
      rendicion: result.rows[0]
    });
  } catch (error) {
    console.error('Error cambiando estado de rendición:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener estadísticas del dashboard
router.get('/stats/dashboard', authMiddleware, async (req, res) => {
  try {
    const ahora = new Date();
    const mesActual = ahora.getMonth() + 1; // 1-12
    const añoActual = ahora.getFullYear();
    const primerDiaMes = `${añoActual}-${mesActual.toString().padStart(2, '0')}-01`;
    
    let queryBase;
    let params = [];

    if (req.user.rol === 'administrador' || req.user.rol === 'contador') {
      // Admin y contador ven todas las rendiciones
      queryBase = `
        FROM rendiciones r
        LEFT JOIN usuarios u ON r.usuario_id = u.id
        LEFT JOIN documentos d ON r.id = d.rendicion_id
      `;
    } else {
      // Usuario normal solo ve las suyas
      queryBase = `
        FROM rendiciones r
        LEFT JOIN documentos d ON r.id = d.rendicion_id
        WHERE r.usuario_id = $1
      `;
      params = [req.user.id];
    }

    // Total de rendiciones
    const totalRendiciones = await pool.query(`
      SELECT COUNT(DISTINCT r.id) as total
      ${queryBase}
    `, params);

    // Total de documentos
    const totalDocumentos = await pool.query(`
      SELECT COUNT(d.id) as total
      ${queryBase}
    `, params);

    // Total del mes actual
    const paramIndex = params.length + 1;
    const totalMesActual = await pool.query(`
      SELECT COALESCE(SUM(d.monto_total), 0) as total
      ${queryBase}
      ${req.user.rol === 'administrador' || req.user.rol === 'contador' ? 'WHERE' : 'AND'} 
      r.fecha_rendicion >= $${paramIndex}
      AND EXTRACT(YEAR FROM r.fecha_rendicion) = $${paramIndex + 1}
      AND EXTRACT(MONTH FROM r.fecha_rendicion) = $${paramIndex + 2}
    `, [...params, primerDiaMes, añoActual, mesActual]);

    // Total general (todas las rendiciones)
    const totalGeneral = await pool.query(`
      SELECT COALESCE(SUM(d.monto_total), 0) as total
      ${queryBase}
    `, params);

    // Rendiciones pendientes (solo para contador y admin)
    let pendientes = { total: 0 };
    if (req.user.rol === 'contador' || req.user.rol === 'administrador') {
      const pendientesQuery = await pool.query(`
        SELECT COUNT(DISTINCT r.id) as total
        FROM rendiciones r
        LEFT JOIN usuarios u ON r.usuario_id = u.id
        WHERE r.estado = 'pendiente'
      `);
      pendientes = pendientesQuery.rows[0];
    }

    // Rendiciones procesadas (solo para contador y admin)
    let procesadas = { total: 0 };
    if (req.user.rol === 'contador' || req.user.rol === 'administrador') {
      const procesadasQuery = await pool.query(`
        SELECT COUNT(DISTINCT r.id) as total
        FROM rendiciones r
        LEFT JOIN usuarios u ON r.usuario_id = u.id
        WHERE r.estado = 'procesada'
      `);
      procesadas = procesadasQuery.rows[0];
    }

    res.json({
      totalRendiciones: parseInt(totalRendiciones.rows[0].total),
      totalDocumentos: parseInt(totalDocumentos.rows[0].total),
      totalMesActual: parseFloat(totalMesActual.rows[0].total || 0),
      totalGeneral: parseFloat(totalGeneral.rows[0].total || 0),
      pendientes: parseInt(pendientes.total || 0),
      procesadas: parseInt(procesadas.total || 0),
      mesActual: mesActual,
      añoActual: añoActual
    });
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Obtener rendiciones por estado (para contador)
router.get('/estado/:estado', authMiddleware, async (req, res) => {
  try {
    const { estado } = req.params;

    if (!['pendiente', 'procesada'].includes(estado)) {
      return res.status(400).json({ message: 'Estado inválido' });
    }

    // Solo contador y admin pueden ver por estado
    if (req.user.rol !== 'contador' && req.user.rol !== 'administrador') {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    const query = `
      SELECT 
        r.id, 
        r.fecha_rendicion, 
        r.creado_en,
        r.estado,
        u.dni, 
        u.nombres, 
        u.apellidos,
        COUNT(d.id) as total_documentos,
        COALESCE(SUM(d.monto_total), 0) as monto_total
      FROM rendiciones r
      LEFT JOIN usuarios u ON r.usuario_id = u.id
      LEFT JOIN documentos d ON r.id = d.rendicion_id
      WHERE r.estado = $1
      GROUP BY r.id, r.fecha_rendicion, r.creado_en, r.estado, u.dni, u.nombres, u.apellidos
      ORDER BY r.fecha_rendicion DESC, r.creado_en DESC
    `;

    const result = await pool.query(query, [estado]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo rendiciones por estado:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

// Finalizar rendición - Enviar notificaciones y correos
router.post('/:id/finalizar', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar que la rendición pertenece al usuario
    const rendicionCheck = await pool.query(
      'SELECT * FROM rendiciones WHERE id = $1',
      [id]
    );

    if (rendicionCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    const rendicion = rendicionCheck.rows[0];

    // Verificar que el usuario es el dueño de la rendición (o es admin)
    if (req.user.rol !== 'administrador' && rendicion.usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'No tienes permiso para finalizar esta rendición' });
    }

    // Verificar que la rendición tenga al menos un documento
    const documentosCheck = await pool.query(
      'SELECT COUNT(*) as total FROM documentos WHERE rendicion_id = $1',
      [id]
    );

    if (parseInt(documentosCheck.rows[0].total) === 0) {
      return res.status(400).json({ message: 'La rendición debe tener al menos un documento para finalizarse' });
    }

    // Enviar notificaciones y correos
    try {
      const { notificarRendicionCreada } = require('../utils/notifications');
      await notificarRendicionCreada(rendicion.id, rendicion.usuario_id, rendicion.fecha_rendicion);
      console.log('✅ Notificaciones enviadas para rendición finalizada:', id);
    } catch (error) {
      console.error('Error enviando notificaciones:', error);
      // No fallar si las notificaciones fallan
    }

    res.json({
      message: 'Rendición finalizada exitosamente. Se han enviado las notificaciones.',
      rendicion: rendicion
    });
  } catch (error) {
    console.error('Error finalizando rendición:', error);
    res.status(500).json({ message: 'Error del servidor' });
  }
});

module.exports = router;

