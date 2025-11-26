const express = require('express');
const router = express.Router();
const pool = require('../database/config');
const { authMiddleware } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

// Generar reporte PDF
router.get('/pdf/:rendicionId', authMiddleware, async (req, res) => {
  try {
    const { rendicionId } = req.params;

    // Obtener rendición con documentos y usuario
    const rendicionResult = await pool.query(
      `SELECT r.*, u.nombres, u.apellidos, u.dni, u.firma_url 
       FROM rendiciones r 
       JOIN usuarios u ON r.usuario_id = u.id 
       WHERE r.id = $1`,
      [rendicionId]
    );

    if (rendicionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    // Verificar permisos
    const rendicion = rendicionResult.rows[0];
    if (req.user.rol !== 'administrador' && req.user.rol !== 'contador' && rendicion.usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    // Obtener documentos
    const documentosResult = await pool.query(
      'SELECT * FROM documentos WHERE rendicion_id = $1 ORDER BY fecha_facturacion ASC',
      [rendicionId]
    );

    const documentos = documentosResult.rows;

    // Crear PDF
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    
    // Configurar headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rendicion-${rendicionId}.pdf"`
    );

    doc.pipe(res);

    // Encabezado
    doc.fontSize(20).text('RENDICIÓN DE GASTOS', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12);
    doc.text(`Fecha del Reporte: ${new Date().toLocaleDateString('es-PE')}`, { align: 'right' });
    doc.moveDown();
    doc.text(`Nombre: ${rendicion.nombres} ${rendicion.apellidos}`, { align: 'left' });
    doc.text(`DNI: ${rendicion.dni}`, { align: 'left' });
    doc.moveDown(2);

    // Tabla de documentos
    const tableTop = doc.y;
    const tableLeft = 50;
    const rowHeight = 25;
    // Ajustar anchos para que todo quepa bien en A4 (ancho disponible ~495 puntos desde tableLeft=50)
    // Ancho total de página A4: 595 puntos, margen izquierdo: 50, margen derecho: 50, disponible: 495
    const columnWidths = {
      fecha: 65,      // Fecha: suficiente para DD/MM/YYYY
      concepto: 130,  // Concepto: reducido para dar espacio a TOTAL
      ruc: 70,        // RUC: suficiente para 11 dígitos
      tipo: 65,       // Tipo: suficiente para "RECIBO CAJA", "FACTURA", etc.
      numero: 85,     // Nro. Doc.: suficiente para números de documento
      total: 80       // TOTAL: espacio adecuado para "S/ 9999.99"
    };
    // Total: 495 puntos (perfecto para el ancho disponible)

    // Encabezados de tabla
    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('FECHA', tableLeft, tableTop);
    doc.text('CONCEPTO', tableLeft + columnWidths.fecha, tableTop);
    doc.text('RUC', tableLeft + columnWidths.fecha + columnWidths.concepto, tableTop);
    doc.text('TIPO', tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc, tableTop);
    doc.text('NRO. DOC.', tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc + columnWidths.tipo, tableTop);
    doc.text('TOTAL', tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc + columnWidths.tipo + columnWidths.numero, tableTop);

    // Línea debajo de encabezados
    doc.moveTo(tableLeft, tableTop + 15)
       .lineTo(tableLeft + Object.values(columnWidths).reduce((a, b) => a + b, 0), tableTop + 15)
       .stroke();

    // Datos de la tabla
    doc.font('Helvetica').fontSize(9);
    let currentY = tableTop + 20;
    let totalFinal = 0;

    documentos.forEach((docItem, index) => {
      if (currentY > 700) { // Nueva página si es necesario
        doc.addPage();
        currentY = 50;
      }

      const fecha = new Date(docItem.fecha_facturacion).toLocaleDateString('es-PE');
      // Truncar concepto a menos caracteres para que quepa mejor
      const concepto = docItem.detalle_concepto ? docItem.detalle_concepto.substring(0, 30) : '-';
      const ruc = docItem.ruc_empresa || '-';
      const tipo = docItem.tipo_documento.replace('_', ' ').toUpperCase();
      const numero = docItem.numero_documento || '-';
      const total = parseFloat(docItem.monto_total).toFixed(2);

      totalFinal += parseFloat(docItem.monto_total);

      doc.text(fecha, tableLeft, currentY);
      doc.text(concepto, tableLeft + columnWidths.fecha, currentY, { width: columnWidths.concepto });
      doc.text(ruc, tableLeft + columnWidths.fecha + columnWidths.concepto, currentY);
      doc.text(tipo, tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc, currentY);
      doc.text(numero, tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc + columnWidths.tipo, currentY);
      doc.text(`S/ ${total}`, tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc + columnWidths.tipo + columnWidths.numero, currentY);

      currentY += rowHeight;

      // Línea separadora
      if (index < documentos.length - 1) {
        doc.moveTo(tableLeft, currentY - 5)
           .lineTo(tableLeft + Object.values(columnWidths).reduce((a, b) => a + b, 0), currentY - 5)
           .stroke();
      }
    });

    // Total final - alineado con la columna TOTAL
    const totalX = tableLeft + columnWidths.fecha + columnWidths.concepto + columnWidths.ruc + columnWidths.tipo + columnWidths.numero;
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text(`TOTAL: S/ ${totalFinal.toFixed(2)}`, totalX, currentY + 10, { width: columnWidths.total, align: 'right' });
    doc.moveDown(3);

    // Firma
    console.log('🔍 Verificando firma para PDF...');
    console.log('🔍 firma_url de BD:', rendicion.firma_url);
    
    if (rendicion.firma_url) {
      // La firma_url se guarda como "/firmas/firma-xxx.jpg" en la BD
      // Necesitamos construir la ruta física: uploads/firmas/firma-xxx.jpg
      let firmaPath;
      
      if (rendicion.firma_url.startsWith('/firmas/')) {
        // Si es "/firmas/firma-xxx.jpg", quitar "/firmas/" y construir la ruta
        const filename = rendicion.firma_url.replace('/firmas/', '');
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', filename);
      } else if (rendicion.firma_url.startsWith('firmas/')) {
        // Si es "firmas/firma-xxx.jpg"
        const filename = rendicion.firma_url.replace('firmas/', '');
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', filename);
      } else {
        // Si solo es el nombre del archivo "firma-xxx.jpg"
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', rendicion.firma_url);
      }
      
      console.log('🔍 Buscando firma en ruta física:', firmaPath);
      console.log('🔍 ¿Existe el archivo?', fs.existsSync(firmaPath));
      
      if (fs.existsSync(firmaPath)) {
        try {
          doc.image(firmaPath, 50, doc.y, { width: 150, height: 80 });
          console.log('✅ Firma agregada al PDF exitosamente');
        } catch (error) {
          console.error('❌ Error agregando imagen de firma al PDF:', error);
        }
      } else {
        console.error('❌ La firma no existe en la ruta:', firmaPath);
        // Intentar rutas alternativas
        const altPath = path.join(__dirname, '..', rendicion.firma_url);
        console.log('🔍 Intentando ruta alternativa:', altPath);
        if (fs.existsSync(altPath)) {
          try {
            doc.image(altPath, 50, doc.y, { width: 150, height: 80 });
            console.log('✅ Firma encontrada en ruta alternativa');
          } catch (error) {
            console.error('❌ Error con ruta alternativa:', error);
          }
        }
      }
    } else {
      console.log('⚠️ No hay firma_url en el usuario');
    }
    doc.moveDown();
    doc.fontSize(10);
    doc.text(`${rendicion.nombres} ${rendicion.apellidos}`, 50, doc.y);
    doc.text('RESPONSABLE', 50, doc.y + 15);

    doc.end();
  } catch (error) {
    console.error('Error generando PDF:', error);
    res.status(500).json({ message: 'Error al generar el PDF' });
  }
});

// Generar reporte Excel
router.get('/excel/:rendicionId', authMiddleware, async (req, res) => {
  try {
    const { rendicionId } = req.params;

    // Obtener rendición con documentos y usuario
    const rendicionResult = await pool.query(
      `SELECT r.*, u.nombres, u.apellidos, u.dni, u.firma_url 
       FROM rendiciones r 
       JOIN usuarios u ON r.usuario_id = u.id 
       WHERE r.id = $1`,
      [rendicionId]
    );

    if (rendicionResult.rows.length === 0) {
      return res.status(404).json({ message: 'Rendición no encontrada' });
    }

    // Verificar permisos
    const rendicion = rendicionResult.rows[0];
    if (req.user.rol !== 'administrador' && req.user.rol !== 'contador' && rendicion.usuario_id !== req.user.id) {
      return res.status(403).json({ message: 'Acceso denegado' });
    }

    // Obtener documentos
    const documentosResult = await pool.query(
      'SELECT * FROM documentos WHERE rendicion_id = $1 ORDER BY fecha_facturacion ASC',
      [rendicionId]
    );

    const documentos = documentosResult.rows;

    // Crear workbook de Excel
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rendición de Gastos');

    // Estilos
    const headerStyle = {
      font: { bold: true, size: 12, color: { argb: 'FFFFFFFF' } },
      fill: {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF4472C4' }
      },
      alignment: { horizontal: 'center', vertical: 'middle' }
    };

    const titleStyle = {
      font: { bold: true, size: 16 }
    };

    // Encabezado
    worksheet.mergeCells('A1:F1');
    worksheet.getCell('A1').value = 'RENDICIÓN DE GASTOS';
    worksheet.getCell('A1').style = titleStyle;
    worksheet.getCell('A1').alignment = { horizontal: 'center' };

    worksheet.getCell('E2').value = 'Fecha del Reporte:';
    worksheet.getCell('F2').value = new Date().toLocaleDateString('es-PE');
    worksheet.getCell('E2').font = { bold: true };

    worksheet.getCell('A3').value = 'Nombre:';
    worksheet.getCell('B3').value = `${rendicion.nombres} ${rendicion.apellidos}`;
    worksheet.getCell('A3').font = { bold: true };

    worksheet.getCell('A4').value = 'DNI:';
    worksheet.getCell('B4').value = rendicion.dni;
    worksheet.getCell('A4').font = { bold: true };

    // Encabezados de tabla
    const headerRow = worksheet.getRow(6);
    headerRow.values = ['FECHA', 'CONCEPTO', 'RUC', 'TIPO', 'NRO. DOC.', 'TOTAL'];
    headerRow.eachCell((cell) => {
      cell.style = headerStyle;
    });

    // Datos de la tabla
    let totalFinal = 0;
    documentos.forEach((docItem, index) => {
      const row = worksheet.getRow(7 + index);
      const fecha = new Date(docItem.fecha_facturacion).toLocaleDateString('es-PE');
      const concepto = docItem.detalle_concepto;
      const ruc = docItem.ruc_empresa || '-';
      const tipo = docItem.tipo_documento.replace('_', ' ').toUpperCase();
      const numero = docItem.numero_documento || '-';
      const total = parseFloat(docItem.monto_total);

      totalFinal += total;

      row.values = [fecha, concepto, ruc, tipo, numero, total];
      row.getCell(6).numFmt = 'S/ #,##0.00'; // Formato de moneda
    });

    // Total final
    const totalRow = worksheet.getRow(7 + documentos.length + 1);
    totalRow.getCell(5).value = 'TOTAL:';
    totalRow.getCell(5).font = { bold: true };
    totalRow.getCell(5).alignment = { horizontal: 'right' };
    totalRow.getCell(6).value = totalFinal;
    totalRow.getCell(6).numFmt = 'S/ #,##0.00';
    totalRow.getCell(6).font = { bold: true };

    // Ajustar ancho de columnas
    worksheet.columns = [
      { width: 15 }, // FECHA
      { width: 40 }, // CONCEPTO
      { width: 15 }, // RUC
      { width: 20 }, // TIPO
      { width: 20 }, // NRO. DOC.
      { width: 15 }  // TOTAL
    ];

    // Aplicar bordes a la tabla
    const dataRange = worksheet.getCell(6, 1).address + ':' + worksheet.getCell(6 + documentos.length, 6).address;
    worksheet.getCell(dataRange.split(':')[0]).border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };

    // Información de firma
    const firmaRow = worksheet.getRow(7 + documentos.length + 3);
    firmaRow.getCell(1).value = `${rendicion.nombres} ${rendicion.apellidos}`;
    firmaRow.getCell(1).font = { bold: true };
    firmaRow.getCell(2).value = 'RESPONSABLE';
    
    // Agregar imagen de firma si existe
    console.log('🔍 Verificando firma para Excel...');
    console.log('🔍 firma_url de BD:', rendicion.firma_url);
    
    if (rendicion.firma_url) {
      // La firma_url se guarda como "/firmas/firma-xxx.jpg" en la BD
      // Necesitamos construir la ruta física: uploads/firmas/firma-xxx.jpg
      let firmaPath;
      
      if (rendicion.firma_url.startsWith('/firmas/')) {
        const filename = rendicion.firma_url.replace('/firmas/', '');
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', filename);
      } else if (rendicion.firma_url.startsWith('firmas/')) {
        const filename = rendicion.firma_url.replace('firmas/', '');
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', filename);
      } else {
        firmaPath = path.join(__dirname, '..', 'uploads', 'firmas', rendicion.firma_url);
      }
      
      console.log('🔍 Buscando firma para Excel en:', firmaPath);
      console.log('🔍 ¿Existe?', fs.existsSync(firmaPath));
      
      if (fs.existsSync(firmaPath)) {
        try {
          // Método 1: Leer como buffer
          const fsPromises = require('fs').promises;
          const imageBuffer = await fsPromises.readFile(firmaPath);
          const extension = path.extname(firmaPath).substring(1).toLowerCase(); // 'png', 'jpg', etc.
          
          const imageId = workbook.addImage({
            buffer: imageBuffer,
            extension: extension
          });
          
          // Insertar imagen en la fila de firma (columna 1, fila de firma)
          worksheet.addImage(imageId, {
            tl: { col: 0, row: 7 + documentos.length + 3 },
            ext: { width: 200, height: 100 }
          });
          
          console.log('✅ Firma agregada al Excel exitosamente');
        } catch (error) {
          console.error('❌ Error agregando imagen de firma al Excel:', error);
          // Intentar ruta alternativa
          try {
            const altPath = path.join(__dirname, '..', rendicion.firma_url);
            if (fs.existsSync(altPath)) {
              const fsPromises = require('fs').promises;
              const imageBuffer = await fsPromises.readFile(altPath);
              const extension = path.extname(altPath).substring(1).toLowerCase();
              
              const imageId = workbook.addImage({
                buffer: imageBuffer,
                extension: extension
              });
              
              worksheet.addImage(imageId, {
                tl: { col: 0, row: 7 + documentos.length + 3 },
                ext: { width: 200, height: 100 }
              });
              console.log('✅ Firma agregada con ruta alternativa');
            }
          } catch (error2) {
            console.error('❌ Error en método alternativo:', error2);
          }
        }
      } else {
        console.error('❌ La firma no existe en la ruta:', firmaPath);
      }
    } else {
      console.log('⚠️ No hay firma_url en el usuario para Excel');
    }

    // Configurar respuesta
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="rendicion-${rendicionId}.xlsx"`
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Error generando Excel:', error);
    res.status(500).json({ message: 'Error al generar el Excel' });
  }
});

module.exports = router;

