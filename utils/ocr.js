const Tesseract = require('tesseract.js');
const path = require('path');

/**
 * Función para extraer datos de una imagen usando OCR
 * @param {string} imagePath - Ruta de la imagen
 * @param {string} tipoDocumento - Tipo de documento esperado
 * @returns {Promise<Object>} - Objeto con los datos extraídos
 */
async function extraerDatosOCR(imagePath, tipoDocumento = 'factura') {
  try {
    console.log('Iniciando OCR para:', imagePath);
    
    // Ejecutar OCR con español
    const { data: { text } } = await Tesseract.recognize(
      imagePath,
      'spa+eng',
      {
        logger: m => {
          if (m.status === 'recognizing text') {
            console.log(`Progreso OCR: ${Math.round(m.progress * 100)}%`);
          }
        }
      }
    );

    console.log('Texto extraído por OCR:', text);
    console.log('Tipo de documento:', tipoDocumento);
    console.log('🔍 Verificando si es Recibo de Caja:', tipoDocumento === 'recibo_caja' || tipoDocumento.includes('recibo_caja'));
    
    // Buscar RUCs de 11 dígitos en el texto completo para diagnóstico y recuperación
    const todosRucs11 = text.match(/(\d{11})/g);
    const todosRucs10 = text.match(/(\d{10})/g);
    
    if (todosRucs11) {
      console.log('🔍 Números de 11 dígitos encontrados en el texto completo:', todosRucs11);
      const rucsValidos11 = todosRucs11.filter(ruc => (ruc.startsWith('10') || ruc.startsWith('20')) && ruc !== '20535891622');
      if (rucsValidos11.length > 0) {
        console.log('✅ RUCs válidos de 11 dígitos encontrados:', rucsValidos11);
      }
    }
    
    if (todosRucs10) {
      console.log('🔍 Números de 10 dígitos encontrados (pueden ser RUCs incompletos):', todosRucs10);
      const rucs10Validos = todosRucs10.filter(ruc => (ruc.startsWith('10') || ruc.startsWith('20')) && ruc !== '20535891622');
      if (rucs10Validos.length > 0) {
        console.log('⚠️ RUCs de 10 dígitos válidos (empiezan con 10 o 20), intentando recuperar el dígito faltante:', rucs10Validos);
      }
    }
    console.log('📄 Primeras líneas del texto OCR:', text.split('\n').slice(0, 3).join(' | '));

    // Procesar el texto para extraer información
    const datosExtraidos = procesarTextoOCR(text, tipoDocumento);
    
    console.log('Datos extraídos:', datosExtraidos);
    console.log('🔍 RUC extraído (antes de validación final):', datosExtraidos.rucEmpresa);
    
    // 🔒 VALIDACIÓN FINAL: Si es factura, el RUC DEBE empezar con 10 o 20
    if ((tipoDocumento === 'factura' || tipoDocumento.includes('factura')) && datosExtraidos.rucEmpresa) {
      const empiezaCon10o20 = datosExtraidos.rucEmpresa.startsWith('10') || datosExtraidos.rucEmpresa.startsWith('20');
      if (!empiezaCon10o20) {
        console.log('❌ ERROR: RUC extraído NO es válido para factura (debe empezar con 10 o 20):', datosExtraidos.rucEmpresa);
        console.log('⚠️ Se dejará el campo RUC en BLANCO para que lo completes manualmente.');
        datosExtraidos.rucEmpresa = ''; // Dejar en blanco si no es válido
      } else {
        console.log('✅ RUC válido confirmado (empieza con 10 o 20):', datosExtraidos.rucEmpresa);
      }
    }

    return {
      textoCompleto: text,
      datos: datosExtraidos,
      confianza: 0.85 // Simulación de confianza
    };
  } catch (error) {
    console.error('Error en OCR:', error);
    throw new Error('Error al procesar la imagen con OCR');
  }
}

/**
 * Procesa el texto extraído por OCR para identificar campos específicos
 * @param {string} texto - Texto completo extraído
 * @param {string} tipoDocumento - Tipo de documento
 * @returns {Object} - Objeto con campos estructurados
 */
function procesarTextoOCR(texto, tipoDocumento) {
  const textoUpper = texto.toUpperCase();
  const lineas = texto.split('\n').filter(l => l.trim().length > 0);

  // ========================================
  // PROCESAMIENTO ESPECIAL PARA RECIBO DE CAJA
  // ========================================
  if (tipoDocumento === 'recibo_caja' || tipoDocumento.includes('recibo_caja')) {
    console.log('📋 Procesando RECIBO DE CAJA con campos especiales...');
    console.log('🔍 Tipo de documento recibido:', tipoDocumento);
    console.log('📄 Primeras líneas del texto OCR:', lineas.slice(0, 10).join('\n'));
    
    // 1. FECHA - Buscar formato "27, 10, 25" o "27/10/25" cerca de "Fecha:"
    let fechaFacturacion = '';
    
    // Buscar "Fecha:" o "FECHA:" en diferentes variaciones
    const fechaKeywords = ['FECHA', 'FECHA:', 'FECHA :'];
    let fechaIndex = -1;
    
    for (const keyword of fechaKeywords) {
      fechaIndex = textoUpper.indexOf(keyword);
      if (fechaIndex >= 0) break;
    }
    
    if (fechaIndex >= 0) {
      // Buscar en los 80 caracteres después de "Fecha:" (más espacio para capturar la fecha)
      const textoFecha = texto.substring(fechaIndex, fechaIndex + 80);
      console.log('🔍 Texto cerca de "Fecha:":', textoFecha);
      
      // Buscar patrones: "27, 10, 25" o "27/10/25" o "27-10-25" o "27 10 25"
      // Priorizar el patrón con comas que es el más común en recibos de caja
      const fechaPatterns = [
        /(\d{1,2})\s*[,]\s*(\d{1,2})\s*[,]\s*(\d{2,4})/, // 27, 10, 25 (prioridad alta - formato con comas)
        /(\d{1,2})\s+(\d{1,2})\s+(\d{2,4})/, // 27 10 25 (con espacios)
        /(\d{1,2})[\/](\d{1,2})[\/](\d{2,4})/, // 27/10/25
        /(\d{1,2})[\-](\d{1,2})[\-](\d{2,4})/ // 27-10-25
      ];
      
      for (const pattern of fechaPatterns) {
        const fechaMatch = textoFecha.match(pattern);
        if (fechaMatch) {
          let day = fechaMatch[1].padStart(2, '0');
          let month = fechaMatch[2].padStart(2, '0');
          let year = fechaMatch[3];
          
          // Si el año tiene 2 dígitos, convertir a 4
          if (year.length === 2) {
            const yearNum = parseInt(year);
            // Para recibos modernos, siempre 20XX (años 00-50 = 2000-2050)
            year = yearNum >= 0 && yearNum <= 50 ? '20' + year : '20' + year;
          }
          
          fechaFacturacion = `${day}/${month}/${year}`;
          console.log('✅ Fecha de Recibo de Caja encontrada:', fechaFacturacion, 'del patrón:', pattern);
          break;
        }
      }
    } else {
      console.log('⚠️ No se encontró "Fecha:" en el texto OCR');
    }

    // 2. CONCEPTO - Buscar después de "Por este desembolso:" o "Motivo de la salida del dinero:"
    let detalleConcepto = '';
    const conceptosKeywords = [
      'ESPECIFIQUE EL TRAMITE DESARROLLADO',
      'TRAMITE DESARROLLADO',
      'POR ESTE DESEMBOLSO',
      'MOTIVO DE LA SALIDA DEL DINERO',
      'ESPECIFIQUE',
      'TRAMITE'
    ];
    
    for (const keyword of conceptosKeywords) {
      const keywordIndex = textoUpper.indexOf(keyword);
      if (keywordIndex >= 0) {
        // Buscar el texto después de la palabra clave (más espacio para capturar líneas múltiples)
        const textoDespues = texto.substring(keywordIndex + keyword.length, keywordIndex + keyword.length + 300);
        console.log('🔍 Texto después de "' + keyword + '":', textoDespues.substring(0, 150));
        
        // Extraer líneas de texto que contengan palabras reales (no solo caracteres aleatorios)
        const lineasConcepto = textoDespues.split('\n')
          .filter(linea => {
            const lineaTrim = linea.trim();
            // Excluir líneas vacías, solo números, checkboxes, etc.
            if (lineaTrim.length < 5) return false;
            if (/^[\d\s\-\/]+$/.test(lineaTrim)) return false; // No solo números
            if (/^[OX\s]+$/.test(lineaTrim)) return false; // No solo checkboxes
            if (lineaTrim.match(/^(MOVILIDAD|CORREO|COMUNICACIONES|LEGALIZACIONES|FORMULARIOS|OTROS)$/i)) return false;
            // Excluir líneas que son claramente basura del OCR (demasiados caracteres repetidos)
            if (/(.)\1{4,}/.test(lineaTrim)) return false; // No caracteres repetidos más de 4 veces
            // Debe tener al menos algunas letras normales
            if (!/[A-Za-z]{3,}/.test(lineaTrim)) return false;
            return true;
          })
          .map(linea => linea.trim())
          .filter(linea => linea.length > 0);
        
        if (lineasConcepto.length > 0) {
          // Tomar las primeras 2-3 líneas que parezcan ser concepto real
          detalleConcepto = lineasConcepto.slice(0, 3).join(' ').substring(0, 200).trim();
          // Limpiar caracteres extraños comunes del OCR
          detalleConcepto = detalleConcepto.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ,.-]/g, ' ').replace(/\s+/g, ' ').trim();
          console.log('✅ Concepto de Recibo de Caja encontrado:', detalleConcepto);
          break;
        }
      }
    }
    
    // Si no encontramos con las palabras clave, buscar líneas que parezcan conceptos REALES
    // Pero solo si tienen sentido (evitar texto basura del OCR)
    if (!detalleConcepto) {
      const lineasConcepto = lineas.filter(linea => {
        const lineaTrim = linea.trim();
        const lineaUpper = lineaTrim.toUpperCase();
        
        // Excluir líneas que son encabezados o campos del formulario
        const excluir = [
          'RECIBO DE CAJA', 'INVERSIONES', 'RIALTO', 'R.U.C.', 'D. FISCAL',
          'FECHA', 'D.N.I.', 'DOMICILIO', 'FIRMA', 'SENOR', 'RECIBE',
          'V° B°', 'GERENTE', 'DIRECTOR', 'CONTADOR', 'CAJA',
          'MOVILIDAD', 'CORREO', 'COMUNICACIONES', 'LEGALIZACIONES', 'FORMULARIOS',
          'CIENTO', 'VEINTE', 'SOLES', 'RECIBO', 'CHICA'
        ];
        
        // Validaciones estrictas para evitar texto basura del OCR:
        if (lineaTrim.length < 10) return false; // Muy corta
        if (excluir.some(palabra => lineaUpper.includes(palabra))) return false; // Es un encabezado
        if (/^\d+$/.test(lineaTrim)) return false; // Solo números
        if (/^S\/\.?\s*\d+/.test(lineaTrim)) return false; // Es un monto
        if (/(.)\1{5,}/.test(lineaTrim)) return false; // Demasiados caracteres repetidos (basura OCR)
        if (!/[A-Za-z]{4,}/.test(lineaTrim)) return false; // No tiene suficientes letras normales
        if (/^[^A-Za-z]*$/.test(lineaTrim.replace(/[^\w]/g, ''))) return false; // No tiene letras después de limpiar
        
        return true;
      });
      
      if (lineasConcepto.length > 0) {
        // Validar que el concepto extraído tenga sentido
        const conceptoCandidato = lineasConcepto.slice(0, 2).join(' ').substring(0, 200).trim();
        
        // Si tiene demasiados caracteres raros o parece basura, dejarlo vacío
        const caracteresRaros = conceptoCandidato.match(/[^\w\sáéíóúñÁÉÍÓÚÑ,.-]/g);
        if (caracteresRaros && caracteresRaros.length > conceptoCandidato.length * 0.3) {
          console.log('⚠️ Concepto descartado por tener demasiados caracteres raros (probable basura OCR)');
          detalleConcepto = '';
        } else {
          detalleConcepto = conceptoCandidato.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ,.-]/g, ' ').replace(/\s+/g, ' ').trim();
          console.log('✅ Concepto encontrado en líneas generales:', detalleConcepto);
        }
      } else {
        console.log('⚠️ No se encontró concepto válido en el Recibo de Caja - se dejará en blanco');
      }
    }
    
    // Validación final: si el concepto parece ser texto basura, dejarlo vacío
    if (detalleConcepto) {
      // Verificar que no sea solo caracteres repetidos o sin sentido
      const tienePalabrasValidas = /[A-Za-z]{4,}/.test(detalleConcepto);
      const caracteresUnicos = new Set(detalleConcepto.replace(/[^A-Za-z]/g, '')).size;
      
      if (!tienePalabrasValidas || caracteresUnicos < 3) {
        console.log('⚠️ Concepto descartado por ser texto basura');
        detalleConcepto = '';
      }
    }

    // 3. RUC (DNI del destinatario) - Buscar "D.N.I." seguido del número
    let rucEmpresa = '';
    const dniKeywords = ['D.N.I.', 'D.N.I', 'DNI', 'D N I'];
    let dniIndex = -1;
    
    for (const keyword of dniKeywords) {
      dniIndex = textoUpper.indexOf(keyword);
      if (dniIndex >= 0) break;
    }
    
    if (dniIndex >= 0) {
      // Buscar el número DNI después de "D.N.I." (puede tener 8 dígitos)
      const textoDni = texto.substring(Math.max(0, dniIndex - 10), dniIndex + 50);
      console.log('🔍 Texto cerca de "D.N.I.:":', textoDni);
      
      // Buscar número de 7-9 dígitos (DNI peruano tiene 8 dígitos, pero puede tener letras al inicio como "Y0221436")
      // Primero intentar con el formato más estricto: D.N.I. seguido de número
      const dniPatterns = [
        /D\.?N\.?I\.?[:\s]*([A-Z]?\d{7,9})/i, // D.N.I.: 10221436 o DNI: 10221436
        /D\.?N\.?I\.?[:\s]*([0-9]{7,9})/, // D.N.I.: 10221436 (sin letras)
        /([0-9]{8})/, // Cualquier número de 8 dígitos cerca de DNI
        /([0-9]{7,9})/ // Números de 7-9 dígitos
      ];
      
      for (const pattern of dniPatterns) {
        const dniMatch = textoDni.match(pattern);
        if (dniMatch && dniMatch[1]) {
          rucEmpresa = dniMatch[1].trim().toUpperCase();
          // Si empieza con letra como "Y", mantenerla; si es solo número, usar solo el número
          console.log('✅ DNI del destinatario encontrado:', rucEmpresa, 'con patrón:', pattern);
          break;
        }
      }
      
      if (!rucEmpresa) {
        console.log('⚠️ No se encontró DNI cerca de "D.N.I."');
      }
    } else {
      console.log('⚠️ No se encontró "D.N.I." en el texto OCR');
    }

    // 4. NÚMERO DE DOCUMENTO - Buscar formato "0003- № 001433" pero solo los números después del "№" o "N°"
    let numeroDocumento = '';
    
    // Buscar patrones como "N°", "№", "Nº" seguido de números
    // Priorizar el patrón completo "0003- № 001433"
    const numeroPatterns = [
      /(\d{4})[\s\-]+[N№º°NoO][°º\s]*(\d{6,})/i, // "0003- № 001433" o "0003-N°001433" o "0003- No 001433"
      /(\d{4})[\s\-]*[N№º°][\s]*(\d{6,})/i, // Similar pero más flexible
      /[N№º°NoO][°º\s]*(\d{6,})/i, // "№ 001433" o "N°001433" o "No 001433"
      /RECIBO.*?(\d{4})[\s\-]+(\d{6,})/i, // Cualquier número de documento cerca de "RECIBO"
      /N[°º]\s*(\d{6,})/i // "N° 001433"
    ];
    
    for (const pattern of numeroPatterns) {
      const numeroMatch = texto.match(pattern);
      if (numeroMatch) {
        // Si el patrón tiene 2 grupos (prefijo + número), combinarlos
        if (numeroMatch[2]) {
          numeroDocumento = numeroMatch[1] + '-' + numeroMatch[2].trim();
        } else if (numeroMatch[1]) {
          numeroDocumento = numeroMatch[1].trim();
        }
        
        if (numeroDocumento) {
          // Limpiar espacios extra
          numeroDocumento = numeroDocumento.replace(/\s+/g, '');
          console.log('✅ Número de documento de Recibo de Caja encontrado:', numeroDocumento, 'con patrón:', pattern);
          break;
        }
      }
    }
    
    // Si no encontramos con los patrones, buscar cualquier número de 6+ dígitos cerca de "RECIBO" o "Nº"
    if (!numeroDocumento) {
      const reciboIndex = textoUpper.indexOf('RECIBO');
      if (reciboIndex >= 0) {
        const textoRecibo = texto.substring(reciboIndex, reciboIndex + 150);
        console.log('🔍 Texto cerca de RECIBO:', textoRecibo);
        const numeroEncontrado = textoRecibo.match(/(\d{4}[\s\-]+\d{6,}|\d{6,})/);
        if (numeroEncontrado && numeroEncontrado[0]) {
          numeroDocumento = numeroEncontrado[0].replace(/\s+/g, '').replace(/-/g, '-');
          console.log('✅ Número de documento encontrado cerca de RECIBO:', numeroDocumento);
        }
      }
    }
    
    if (!numeroDocumento) {
      console.log('⚠️ No se encontró número de documento en el Recibo de Caja');
    }

    // 5. MONTO TOTAL - Buscar en caja/recuadro superior, formato "S/. 120.00"
    let montoTotal = '';
    
    // Buscar "S/." o "S/" seguido de número con decimales en la parte superior del documento
    // Priorizar el que está en una caja/recuadro (generalmente en las primeras líneas)
    const montoPatterns = [
      /S\/\.?\s*(\d+[.,]\d{2})/, // "S/. 120.00" o "S/ 120,00" (prioridad - formato con decimales)
      /S\/\.?\s*(\d+)/ // "S/. 120" (sin decimales, menos común)
    ];
    
    // Buscar en las primeras 800 caracteres (parte superior del documento donde suele estar el monto)
    const textoSuperior = texto.substring(0, 800);
    console.log('🔍 Texto superior para buscar monto:', textoSuperior.substring(0, 200));
    
    for (const pattern of montoPatterns) {
      const montoMatch = textoSuperior.match(pattern);
      if (montoMatch && montoMatch[1]) {
        montoTotal = montoMatch[1].replace(',', '.');
        // Si no tiene decimales, agregar .00
        if (!montoTotal.includes('.')) {
          montoTotal = montoTotal + '.00';
        }
        console.log('✅ Monto total de Recibo de Caja encontrado:', montoTotal, 'con patrón:', pattern);
        break;
      }
    }
    
    // Si no encontramos en la parte superior, buscar en todo el texto (pero priorizar los primeros)
    if (!montoTotal) {
      const todosMontos = texto.match(/S\/\.?\s*(\d+[.,]\d{2})/g);
      if (todosMontos && todosMontos.length > 0) {
        // Tomar el primero (generalmente es el monto principal en la parte superior)
        montoTotal = todosMontos[0].replace(/S\/\.?\s*/gi, '').replace(',', '.');
        console.log('✅ Monto encontrado en todo el texto:', montoTotal);
      }
    }
    
    if (!montoTotal) {
      console.log('⚠️ No se encontró monto total en el Recibo de Caja');
    }

    // Retornar datos extraídos para Recibo de Caja
    const resultado = {
      fechaFacturacion: fechaFacturacion || new Date().toLocaleDateString('es-PE'),
      rucEmpresa: rucEmpresa || '',
      detalleConcepto: detalleConcepto || '',
      tipoDocumento: 'recibo_caja',
      numeroDocumento: numeroDocumento || '',
      montoTotal: montoTotal || '0.00'
    };
    
    console.log('📋 RESULTADO FINAL DEL OCR PARA RECIBO DE CAJA:');
    console.log('  - Fecha:', resultado.fechaFacturacion);
    console.log('  - RUC (DNI):', resultado.rucEmpresa || '(no encontrado)');
    console.log('  - Concepto:', resultado.detalleConcepto || '(no encontrado)');
    console.log('  - Número Doc:', resultado.numeroDocumento || '(no encontrado)');
    console.log('  - Monto Total:', resultado.montoTotal);
    
    return resultado;
  }

  // ========================================
  // PROCESAMIENTO ESPECIAL PARA RECIBO POR HONORARIO
  // ========================================
  if (tipoDocumento === 'recibo_honorario' || tipoDocumento.includes('recibo_honorario')) {
    console.log('📋 Procesando RECIBO POR HONORARIO con campos especiales...');
    console.log('🔍 Tipo de documento recibido:', tipoDocumento);
    console.log('📄 Primeras líneas del texto OCR:', lineas.slice(0, 15).join('\n'));
    
    // 1. RUC - Buscar en la parte superior (imagen 2)
    // Formato: "R.U.C. 10440759047" o "RUC 10440759047"
    let rucEmpresa = '';
    const rucKeywords = ['R.U.C.', 'R.U.C', 'RUC', 'R U C'];
    
    // Buscar en las primeras líneas (parte superior del documento)
    const textoSuperior = texto.substring(0, 500);
    console.log('🔍 Texto superior para buscar RUC:', textoSuperior.substring(0, 200));
    
    for (const keyword of rucKeywords) {
      const rucIndex = textoUpper.indexOf(keyword);
      if (rucIndex >= 0) {
        // Buscar el número de RUC después de la keyword
        const textoRuc = texto.substring(rucIndex, rucIndex + 50);
        console.log('🔍 Texto cerca de "' + keyword + '":', textoRuc);
        
        // Buscar número de 10 o 11 dígitos después de R.U.C.
        const rucPatterns = [
          /R\.?U\.?C\.?[:\s]*(\d{10,11})/i, // "R.U.C. 10440759047" o "RUC: 10440759047"
          /(\d{10,11})/ // Cualquier número de 10-11 dígitos cerca de RUC
        ];
        
        for (const pattern of rucPatterns) {
          const rucMatch = textoRuc.match(pattern);
          if (rucMatch && rucMatch[1]) {
            rucEmpresa = rucMatch[1].trim();
            // Excluir el RUC del cliente si aparece
            if (rucEmpresa !== '20535891622') {
              console.log('✅ RUC de Recibo por Honorario encontrado:', rucEmpresa, 'con patrón:', pattern);
              break;
            }
          }
        }
        if (rucEmpresa) break;
      }
    }
    
    if (!rucEmpresa) {
      console.log('⚠️ No se encontró RUC en la parte superior del Recibo por Honorario');
    }

    // 2. CONCEPTO - Buscar después de "Por concepto de" (imagen 3)
    // Ejemplo: "Por concepto de PREPARACIÓN DE 100 POLLOS PARA POLLADA POR ANIVERSARIO"
    let detalleConcepto = '';
    const conceptoKeywords = ['POR CONCEPTO DE', 'POR CONCEPTO', 'CONCEPTO DE', 'CONCEPTO:'];
    
    for (const keyword of conceptoKeywords) {
      const conceptoIndex = textoUpper.indexOf(keyword);
      if (conceptoIndex >= 0) {
        // Buscar el texto después de "Por concepto de"
        const textoDespues = texto.substring(conceptoIndex + keyword.length, conceptoIndex + keyword.length + 200);
        console.log('🔍 Texto después de "' + keyword + '":', textoDespues.substring(0, 150));
        
        // Extraer las líneas que parezcan ser el concepto
        const lineasConcepto = textoDespues.split('\n')
          .map(linea => linea.trim())
          .filter(linea => {
            const lineaTrim = linea.trim();
            // Excluir líneas vacías, solo números, montos
            if (lineaTrim.length < 5) return false;
            if (/^[\d\s\-\/]+$/.test(lineaTrim)) return false;
            if (/^S\/\.?\s*\d+/.test(lineaTrim)) return false; // No montos
            if (/(.)\1{4,}/.test(lineaTrim)) return false; // No caracteres repetidos
            if (!/[A-Za-z]{3,}/.test(lineaTrim)) return false; // Debe tener letras
            return true;
          })
          .slice(0, 3); // Tomar hasta 3 líneas
        
        if (lineasConcepto.length > 0) {
          detalleConcepto = lineasConcepto.join(' ').substring(0, 200).trim();
          // Limpiar caracteres extraños
          detalleConcepto = detalleConcepto.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ,.-]/g, ' ').replace(/\s+/g, ' ').trim();
          console.log('✅ Concepto de Recibo por Honorario encontrado:', detalleConcepto);
          break;
        }
      }
    }
    
    if (!detalleConcepto) {
      console.log('⚠️ No se encontró concepto en el Recibo por Honorario');
    }

    // 3. FECHA - Buscar después de "Fecha de emisión" (imagen 4)
    // Ejemplo: "Fecha de emisión 14 de Noviembre del 2025"
    let fechaFacturacion = '';
    const fechaKeywords = ['FECHA DE EMISION', 'FECHA DE EMISIÓN', 'FECHA DE EMISION:', 'FECHA DE EMISIÓN:'];
    
    for (const keyword of fechaKeywords) {
      const fechaIndex = textoUpper.indexOf(keyword);
      if (fechaIndex >= 0) {
        const textoFecha = texto.substring(fechaIndex, fechaIndex + 100);
        console.log('🔍 Texto cerca de "' + keyword + '":', textoFecha);
        
        // Buscar patrones de fecha como "14 de Noviembre del 2025" o "14/11/2025"
        const fechaPatterns = [
          /(\d{1,2})\s+de\s+([A-Za-záéíóúñÁÉÍÓÚÑ]+)\s+del\s+(\d{4})/i, // "14 de Noviembre del 2025"
          /(\d{1,2})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{4})/, // "14/11/2025" o "14-11-2025"
          /(\d{1,2})\s+(\d{1,2})\s+(\d{4})/ // "14 11 2025"
        ];
        
        for (const pattern of fechaPatterns) {
          const fechaMatch = textoFecha.match(pattern);
          if (fechaMatch) {
            let day, month, year;
            
            if (fechaMatch[2] && /^[A-Za-záéíóúñÁÉÍÓÚÑ]+$/.test(fechaMatch[2])) {
              // Formato: "14 de Noviembre del 2025"
              day = fechaMatch[1].padStart(2, '0');
              const meses = {
                'enero': '01', 'febrero': '02', 'marzo': '03', 'abril': '04',
                'mayo': '05', 'junio': '06', 'julio': '07', 'agosto': '08',
                'septiembre': '09', 'setiembre': '09', 'octubre': '10', 'noviembre': '11', 'diciembre': '12'
              };
              const mesNombre = fechaMatch[2].toLowerCase().trim();
              month = meses[mesNombre] || '01';
              year = fechaMatch[3];
            } else {
              // Formato numérico: "14/11/2025"
              day = fechaMatch[1].padStart(2, '0');
              month = fechaMatch[2].padStart(2, '0');
              year = fechaMatch[3];
            }
            
            fechaFacturacion = `${day}/${month}/${year}`;
            console.log('✅ Fecha de Recibo por Honorario encontrada:', fechaFacturacion, 'con patrón:', pattern);
            break;
          }
        }
        if (fechaFacturacion) break;
      }
    }
    
    if (!fechaFacturacion) {
      console.log('⚠️ No se encontró fecha de emisión en el Recibo por Honorario');
    }

    // 4. NÚMERO DE DOCUMENTO - Buscar después de "Nro:" o "N°:" (imagen 5)
    // Ejemplo: "Nro: E001-51" o "N°: E001-51"
    let numeroDocumento = '';
    const numeroKeywords = ['NRO:', 'NRO :', 'N°:', 'N° :', 'Nº:', 'NUMERO:', 'NUMERO :'];
    
    for (const keyword of numeroKeywords) {
      const numeroIndex = textoUpper.indexOf(keyword);
      if (numeroIndex >= 0) {
        const textoNumero = texto.substring(numeroIndex, numeroIndex + 30);
        console.log('🔍 Texto cerca de "' + keyword + '":', textoNumero);
        
        // Buscar formato como "E001-51" o "E001 - 51" o "E001- 51"
        const numeroPatterns = [
          /[ENRO:°º\s]*([A-Z]\d{3}[\s\-]*\d{1,6})/i, // "E001-51" o "E001 - 51"
          /([A-Z]?\d{3}[\s\-]*\d{1,6})/ // Más flexible
        ];
        
        for (const pattern of numeroPatterns) {
          const numeroMatch = textoNumero.match(pattern);
          if (numeroMatch && numeroMatch[1]) {
            numeroDocumento = numeroMatch[1].trim().toUpperCase().replace(/\s+/g, '');
            // Asegurar que tenga el formato con guión
            if (!numeroDocumento.includes('-') && numeroDocumento.length > 4) {
              numeroDocumento = numeroDocumento.substring(0, 4) + '-' + numeroDocumento.substring(4);
            }
            console.log('✅ Número de documento de Recibo por Honorario encontrado:', numeroDocumento, 'con patrón:', pattern);
            break;
          }
        }
        if (numeroDocumento) break;
      }
    }
    
    if (!numeroDocumento) {
      console.log('⚠️ No se encontró número de documento en el Recibo por Honorario');
    }

    // 5. MONTO TOTAL - Buscar en "Total Neto Recibido" o "Total" (imagen 6)
    // Ejemplo: "Total Neto Recibido: 1,150.00 SOLES"
    let montoTotal = '';
    const montoKeywords = ['TOTAL NETO RECIBIDO', 'TOTAL NETO', 'TOTAL POR HONORARIOS', 'TOTAL'];
    
    for (const keyword of montoKeywords) {
      const montoIndex = textoUpper.indexOf(keyword);
      if (montoIndex >= 0) {
        const textoMonto = texto.substring(montoIndex, montoIndex + 80);
        console.log('🔍 Texto cerca de "' + keyword + '":', textoMonto);
        
        // Buscar formato: "1,150.00" o "1150.00" o "1.150,00"
        const montoPatterns = [
          /(\d{1,3}(?:[.,]\d{3})*[.,]\d{2})/, // "1,150.00" o "1.150,00"
          /(\d+[.,]\d{2})/, // "1150.00" o "1150,00"
          /(\d+)/ // Solo números si no tiene decimales
        ];
        
        for (const pattern of montoPatterns) {
          const montoMatch = textoMonto.match(pattern);
          if (montoMatch && montoMatch[1]) {
            montoTotal = montoMatch[1].replace(/,/g, '').replace(/\./g, '.');
            // Si no tiene decimales, agregar .00
            if (!montoTotal.includes('.')) {
              montoTotal = montoTotal + '.00';
            } else if (montoTotal.split('.')[1] && montoTotal.split('.')[1].length === 1) {
              montoTotal = montoTotal + '0';
            }
            console.log('✅ Monto total de Recibo por Honorario encontrado:', montoTotal, 'con patrón:', pattern);
            break;
          }
        }
        if (montoTotal) break;
      }
    }
    
    if (!montoTotal) {
      console.log('⚠️ No se encontró monto total en el Recibo por Honorario');
    }

    // Retornar datos extraídos para Recibo por Honorario
    const resultado = {
      fechaFacturacion: fechaFacturacion || '',
      rucEmpresa: rucEmpresa || '',
      detalleConcepto: detalleConcepto || '',
      tipoDocumento: 'recibo_honorario',
      numeroDocumento: numeroDocumento || '',
      montoTotal: montoTotal || '0.00'
    };
    
    console.log('📋 RESULTADO FINAL DEL OCR PARA RECIBO POR HONORARIO:');
    console.log('  - Fecha:', resultado.fechaFacturacion || '(no encontrada)');
    console.log('  - RUC:', resultado.rucEmpresa || '(no encontrado)');
    console.log('  - Concepto:', resultado.detalleConcepto || '(no encontrado)');
    console.log('  - Número Doc:', resultado.numeroDocumento || '(no encontrado)');
    console.log('  - Monto Total:', resultado.montoTotal);
    
    return resultado;
  }

  // ========================================
  // PROCESAMIENTO NORMAL PARA OTROS DOCUMENTOS
  // ========================================
  
  // Extraer RUC - buscar donde diga "RUC" excepto el nuestro (20535891622)
  let rucEmpresa = '';
  const rucDelCliente = '20535891622'; // RUC a ignorar (nuestro RUC)
  
  // Para FACTURAS: buscar específicamente "RUC" seguido de números
  // ⚠️ IMPORTANTE: Los RUCs válidos en Perú para empresas SIEMPRE empiezan con 10 o 20
  if (tipoDocumento === 'factura' || tipoDocumento.includes('factura')) {
    // Función auxiliar para validar si es un RUC válido (empieza con 10 o 20)
    // Los RUCs peruanos pueden tener 10 o 11 dígitos, pero siempre empiezan con 10 o 20
    const esRucValido = (ruc) => {
      return ruc && (ruc.length === 11 || ruc.length === 10) && (ruc.startsWith('10') || ruc.startsWith('20'));
    };
    
    // PRIMERO: Buscar específicamente en la PRIMERA LÍNEA - donde siempre está el RUC de la empresa emisora
    // Ejemplo: "LIMA EXPRESA S.A.C. RUC : 20523621212"
    const primeraLinea = lineas[0] || '';
    const segundaLinea = lineas[1] || '';
    console.log('🔍 Primera línea completa:', primeraLinea);
    console.log('🔍 Segunda línea:', segundaLinea);
    
    // Buscar RUC: PRIORIZAR 11 dígitos (estándar peruano)
    // Buscar patrón: RUC seguido de : o espacio, luego exactamente 11 dígitos
    let rucMatchPrimera = primeraLinea.match(/RUC\s*:?\s*(\d{11})/i);
    
    // Si no encuentra 11 dígitos, buscar el patrón pero con posibilidad de que esté en la siguiente línea
    if (!rucMatchPrimera) {
      // Intentar con las primeras dos líneas combinadas (por si el RUC está dividido)
      const primerasDosLineasJuntas = (primeraLinea + ' ' + segundaLinea).trim();
      rucMatchPrimera = primerasDosLineasJuntas.match(/RUC\s*:?\s*(\d{11})/i);
    }
    
    // Si aún no encuentra, buscar cualquier número de 11 dígitos que empiece con 10 o 20 después de "RUC"
    if (!rucMatchPrimera) {
      // Buscar en un rango más amplio: desde "RUC" hasta el final de la segunda línea
      const textoBusqueda = (primeraLinea + ' ' + segundaLinea).substring(0, 200);
      const todosLosNumeros11 = textoBusqueda.match(/(\d{11})/g);
      if (todosLosNumeros11) {
        // Buscar el que está después de "RUC" y empieza con 10 o 20
        const posicionRuc = textoBusqueda.toUpperCase().indexOf('RUC');
        if (posicionRuc >= 0) {
          const textoDespuesRuc = textoBusqueda.substring(posicionRuc);
          for (const numero of todosLosNumeros11) {
            if ((numero.startsWith('10') || numero.startsWith('20')) && 
                numero !== rucDelCliente && 
                textoDespuesRuc.includes(numero)) {
              rucMatchPrimera = [null, numero]; // Simular match
              console.log('✅ Encontré RUC de 11 dígitos cerca de "RUC":', numero);
              break;
            }
          }
        }
      }
    }
    
    if (rucMatchPrimera && rucMatchPrimera[1]) {
      let rucCandidato = rucMatchPrimera[1];
      console.log('🔍 RUC candidato encontrado:', rucCandidato, '(longitud:', rucCandidato.length, ')');
      
      // Si encontramos solo 10 dígitos pero empieza con 10 o 20, intentar buscar el dígito faltante
      if (rucCandidato.length === 10 && (rucCandidato.startsWith('10') || rucCandidato.startsWith('20'))) {
        console.log('⚠️ RUC tiene solo 10 dígitos, buscando el dígito faltante...');
        
        // ESTRATEGIA 1: Buscar en el texto completo si hay un RUC de 11 dígitos que empiece igual
        const textoCompleto = texto.substring(0, 500); // Primeros 500 caracteres
        const match11Completo = textoCompleto.match(new RegExp(rucCandidato + '(\\d)', 'i'));
        if (match11Completo && match11Completo[1] && /^\d$/.test(match11Completo[1])) {
          rucCandidato = rucCandidato + match11Completo[1];
          console.log('✅ ESTRATEGIA 1: Encontré el dígito faltante en el texto completo! RUC completo:', rucCandidato);
        } else {
          // ESTRATEGIA 2: Buscar en el contexto inmediato después del RUC de 10 dígitos
          const posicionRuc = primeraLinea.indexOf(rucCandidato);
          if (posicionRuc >= 0) {
            const contextoInmediato = primeraLinea.substring(posicionRuc + rucCandidato.length, posicionRuc + rucCandidato.length + 5);
            console.log('🔍 Contexto inmediato después del RUC:', contextoInmediato);
            
            const siguienteChar = contextoInmediato.trim().charAt(0);
            if (/^\d$/.test(siguienteChar)) {
              rucCandidato = rucCandidato + siguienteChar;
              console.log('✅ ESTRATEGIA 2: Encontré el dígito faltante justo después! RUC completo:', rucCandidato);
            } else {
              // ESTRATEGIA 3: Buscar si hay espacios o caracteres entre el RUC y el último dígito
              const matchConEspacio = primeraLinea.match(new RegExp(rucCandidato + '[\\s:]+(\\d)'));
              if (matchConEspacio && matchConEspacio[1]) {
                rucCandidato = rucCandidato + matchConEspacio[1];
                console.log('✅ ESTRATEGIA 3: Encontré el dígito faltante después de espacio/caracteres! RUC completo:', rucCandidato);
              } else {
                // ESTRATEGIA 4: Buscar en las primeras líneas combinadas (por si está en otra línea)
                const primerasLineasCombinadas = lineas.slice(0, 3).join(' ');
                const matchEnLineas = primerasLineasCombinadas.match(new RegExp(rucCandidato + '(\\d)', 'i'));
                if (matchEnLineas && matchEnLineas[1]) {
                  rucCandidato = rucCandidato + matchEnLineas[1];
                  console.log('✅ ESTRATEGIA 4: Encontré el dígito faltante en líneas combinadas! RUC completo:', rucCandidato);
                }
              }
            }
          }
        }
      }
      
      // Validar que sea un RUC válido (empieza con 10 o 20) y no sea el nuestro
      if (rucCandidato !== rucDelCliente && esRucValido(rucCandidato)) {
        rucEmpresa = rucCandidato;
        console.log('✅ RUC válido encontrado en PRIMERA LÍNEA (empieza con 10 o 20):', rucEmpresa);
      } else {
        console.log('⚠️ Número encontrado pero NO es un RUC válido:', rucCandidato, '(los RUCs válidos empiezan con 10 o 20)');
        if (rucCandidato === rucDelCliente) {
          console.log('⚠️ Este es nuestro propio RUC, se ignorará');
        }
      }
    } else {
      console.log('⚠️ No se encontró un RUC de 11 dígitos en las primeras líneas');
    }
    
    // Si no encontramos en la primera línea válida, buscar en las primeras dos líneas
    if (!rucEmpresa) {
      const segundaLinea = lineas[1] || '';
      const primerasDosLineas = (primeraLinea + ' ' + segundaLinea).trim();
      const rucMatchSuperior = primerasDosLineas.match(/RUC\s*:?\s*(\d{10,11})/i);
      if (rucMatchSuperior && rucMatchSuperior[1]) {
        const rucCandidato = rucMatchSuperior[1];
        if (rucCandidato !== rucDelCliente && esRucValido(rucCandidato)) {
          rucEmpresa = rucCandidato;
          console.log('✅ RUC válido encontrado en primeras 2 líneas (empieza con 10 o 20):', rucEmpresa);
        }
      }
    }
    
    // Si aún no encontramos, buscar todas las ocurrencias pero SOLO aceptar RUCs que empiecen con 10 o 20
    if (!rucEmpresa) {
      const todosRucs = texto.match(/RUC\s*:?\s*(\d{10,11})/gi);
      
      if (todosRucs && todosRucs.length > 0) {
        // Procesar cada coincidencia y encontrar el que NO es nuestro RUC y es válido (empieza con 10 o 20)
        for (const match of todosRucs) {
          const rucEncontrado = match.match(/(\d{10,11})/);
          if (rucEncontrado && rucEncontrado[1]) {
            const rucCandidato = rucEncontrado[1];
            // Validar que sea un RUC válido (empieza con 10 o 20) y no sea el nuestro
            if (rucCandidato !== rucDelCliente && esRucValido(rucCandidato)) {
              rucEmpresa = rucCandidato;
              console.log('✅ RUC válido encontrado (empieza con 10 o 20):', rucEmpresa);
              break;
            }
          }
        }
      }
    }
    
    // Si aún no encontramos un RUC válido, dejarlo en blanco
    if (!rucEmpresa) {
      console.log('⚠️ No se encontró un RUC válido (que empiece con 10 o 20) en la factura. Se dejará en blanco.');
    }
  } else {
    // Para otros tipos de documentos, usar la lógica anterior
    const rucPatterns = [
      /^[^\n]*RUC[:\s]*(\d{11})/im,
      /LIMA\s+EXPRESA.*?RUC[:\s]*(\d{11})/i,
      /^[^\n]{0,100}RUC[:\s]*(\d{11})/im
    ];
    
    for (const pattern of rucPatterns) {
      const match = texto.match(pattern);
      if (match && match[1] && match[1] !== rucDelCliente) {
        rucEmpresa = match[1];
        break;
      }
    }
  }

  // Extraer fecha - Buscar "F. Emision" o "Fecha de Emision" y convertir formato
  // Para FACTURAS: formato esperado "F.Emision:18/11/25" o "F. Emision: 18/11/25"
  let fechaFacturacion = '';
  
  if (tipoDocumento === 'factura' || tipoDocumento.includes('factura')) {
    // Patrones específicos para facturas
    const fechaPatterns = [
      /F\.Emision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i, // F.Emision:18/11/25
      /F[\.\s]+Emision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i, // F. Emision: 18/11/25
      /F[\.\s]*Emision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})/i, // F Emision:18/11/25
      /Fecha\s+de\s+[Ee]mision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i, // Fecha de Emision
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})\s+\d{2}:\d{2}:\d{2}/i // 18/11/25 07:33:01 (con hora)
    ];
    
    for (const pattern of fechaPatterns) {
      const fechaMatch = texto.match(pattern);
      if (fechaMatch) {
        let day = fechaMatch[1].padStart(2, '0');
        let month = fechaMatch[2].padStart(2, '0');
        let year = fechaMatch[3];
        
        // Si el año tiene 2 dígitos, convertir a 4
        if (year.length === 2) {
          const yearNum = parseInt(year);
          // Para facturas recientes, asumir 20XX
          // Si el año es mayor a 50, podría ser 19XX, pero para facturas modernas es 20XX
          year = yearNum >= 0 && yearNum <= 50 ? '20' + year : 
                 yearNum > 50 ? '19' + year : '20' + year;
        }
        
        // Formato final: DD/MM/YYYY
        fechaFacturacion = `${day}/${month}/${year}`;
        console.log('✅ Fecha encontrada:', fechaFacturacion);
        break;
      }
    }
    
    // Si no encontramos con los patrones específicos, buscar cualquier fecha cerca de "Emision"
    if (!fechaFacturacion) {
      const emisionIndex = texto.toUpperCase().indexOf('EMISION');
      if (emisionIndex >= 0) {
        // Buscar fecha en los 50 caracteres después de "Emision"
      const textoDespuesEmision = texto.substring(emisionIndex, emisionIndex + 50);
      const fechaCercana = textoDespuesEmision.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
      if (fechaCercana) {
        let day = fechaCercana[1].padStart(2, '0');
        let month = fechaCercana[2].padStart(2, '0');
        let year = fechaCercana[3];
        if (year.length === 2) {
          year = '20' + year;
        }
        fechaFacturacion = `${day}/${month}/${year}`;
        console.log('✅ Fecha encontrada cerca de Emision:', fechaFacturacion);
      }
      }
    }
  } else {
    // Para otros tipos de documentos
    const fechaPatterns = [
      /F[\.\s]*[Ee]mision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i,
      /Fecha\s+de\s+[Ee]mision[:\s]*(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/i,
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})\s+\d{2}:\d{2}:\d{2}/i,
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/,
      /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})/
    ];
    
    for (const pattern of fechaPatterns) {
      const fechaMatch = texto.match(pattern);
      if (fechaMatch) {
        let day = fechaMatch[1].padStart(2, '0');
        let month = fechaMatch[2].padStart(2, '0');
        let year = fechaMatch[3];
        if (year.length === 2) {
          const yearNum = parseInt(year);
          year = yearNum > 50 ? '19' + year : '20' + year;
        }
        fechaFacturacion = `${day}/${month}/${year}`;
        break;
      }
    }
  }

  // Extraer número de documento - Formato: 4 letras/números, guion, más números (ej: F805-1688940)
  const numeroPatterns = [
    /FACTURA\s+ELECTRONICA[:\s]*([A-Z0-9]{4}[\s\-]*\d+)/i, // FACTURA ELECTRONICA F805-1688940
    /FACTURA[:\s]*([A-Z0-9]{4}[\s\-]*\d+)/i, // FACTURA F805-1688940
    /([A-Z]{1,4}\d{0,3}[\s\-]+\d{6,})/i, // F805-1688940 o F246-00058107
    /([A-Z]\d{3}[\s\-]+\d{7,})/i, // F805-1688940 (formato exacto)
    /BOLETA[:\s]*([A-Z0-9]{4}[\s\-]*\d+)/i,
    /RECIBO[:\s]*([A-Z0-9]{4}[\s\-]*\d+)/i
  ];
  
  let numeroDocumento = '';
  for (const pattern of numeroPatterns) {
    const numeroMatch = texto.match(pattern);
    if (numeroMatch) {
      numeroDocumento = numeroMatch[1] || numeroMatch[0];
      // Limpiar espacios y normalizar guion
      numeroDocumento = numeroDocumento.replace(/\s+/g, '').replace(/-/g, '-').toUpperCase();
      // Asegurar que tenga el formato correcto (4 caracteres, guion, números)
      if (numeroDocumento.match(/^[A-Z0-9]{4}-\d+$/)) {
        break;
      }
    }
  }

  // Extraer monto total (buscar "IMPORTE TOTAL", "TOTAL", "SON", "S/", etc.)
  const montoPatterns = [
    /IMPORTE\s+TOTAL[:\s]*S\/?\s*(\d+[.,]\d{2})/i,
    /TOTAL\s+VENTAS[:\s]*S\/?\s*(\d+[.,]\d{2})/i,
    /TOTAL[:\s]*S\/?\s*(\d+[.,]\d{2})/i,
    /SON[:\s]*S\/?\s*(\d+[.,]\d{2})/i
  ];
  
  let montoTotal = '';
  for (const pattern of montoPatterns) {
    const montoMatch = texto.match(pattern);
    if (montoMatch) {
      montoTotal = montoMatch[1].replace(',', '.');
      break;
    }
  }
  
  // Si no se encontró con los patrones específicos, buscar cualquier S/ seguido de número
  if (!montoTotal) {
    const todosMontos = texto.match(/S\/?\s*(\d+[.,]\d{2})/g);
    if (todosMontos && todosMontos.length > 0) {
      // Tomar el último (generalmente es el total)
      const ultimoMonto = todosMontos[todosMontos.length - 1];
      montoTotal = ultimoMonto.replace(/S\/?\s*/gi, '').replace(',', '.');
    }
  }

  // Extraer concepto/detalle - Si no está claro, dejarlo en blanco
  // Buscar descripciones/conceptos evitando encabezados, RUCs, totales
  const palabrasClaveExcluir = [
    'FACTURA', 'BOLETA', 'RUC', 'TOTAL', 'IGV', 'SUBTOTAL', 'FECHA', 'NRO',
    'EMISION', 'CAJERO', 'CLIENTE', 'IMPORTE', 'VENTAS', 'GRAVADAS',
    'LIMA EXPRESA', 'RAZON SOCIAL', 'INVERSIONES'
  ];
  
  const lineasConcepto = lineas.filter(linea => {
    const lineaUpper = linea.toUpperCase().trim();
    const esRUC = /^\d{11}$/.test(lineaUpper) || /RUC/.test(lineaUpper);
    const tienePalabraClave = palabrasClaveExcluir.some(palabra => lineaUpper.includes(palabra));
    const esFecha = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(lineaUpper);
    const esMonto = /S\/?\s*\d+/.test(lineaUpper);
    
    return !esRUC && !tienePalabraClave && !esFecha && !esMonto && 
           lineaUpper.length > 5 && // Al menos 5 caracteres
           !/^[A-Z\s]{0,}$/.test(lineaUpper.replace(/[^A-Z]/g, '')); // No solo mayúsculas sin sentido
  });

  // Si encontramos conceptos claros, usarlos. Si no, dejar vacío
  const detalleConcepto = lineasConcepto.length > 0 
    ? lineasConcepto.slice(0, 2).join(' ').substring(0, 200).trim()
    : ''; // Dejarlo en blanco si no está claro

  return {
    fechaFacturacion: fechaFacturacion || new Date().toLocaleDateString('es-PE'),
    rucEmpresa: rucEmpresa || '',
    detalleConcepto: detalleConcepto.trim(),
    tipoDocumento: tipoDocumento || 'factura',
    numeroDocumento: numeroDocumento || '',
    montoTotal: montoTotal || '0.00'
  };
}

/**
 * Simulación de OCR para desarrollo/pruebas
 * @param {string} imagePath - Ruta de la imagen
 * @param {string} tipoDocumento - Tipo de documento
 * @returns {Promise<Object>} - Datos simulados
 */
async function simularOCR(imagePath, tipoDocumento = 'factura') {
  // Datos simulados basados en el tipo de documento
  const datosSimulados = {
    factura: {
      fechaFacturacion: '19/11/2025',
      rucEmpresa: '20112273922',
      detalleConcepto: 'ARTICULOS MANTENIMIENTO',
      tipoDocumento: 'factura',
      numeroDocumento: 'F246-00058107',
      montoTotal: '152.60'
    },
    boleta_venta: {
      fechaFacturacion: new Date().toLocaleDateString('es-PE'),
      rucEmpresa: '20492092313',
      detalleConcepto: 'PRODUCTOS VARIOS',
      tipoDocumento: 'boleta_venta',
      numeroDocumento: 'B001-00012345',
      montoTotal: '100.00'
    },
    recibo_caja: {
      fechaFacturacion: new Date().toLocaleDateString('es-PE'),
      rucEmpresa: '40221436',
      detalleConcepto: 'SERVICIO PRESTADO',
      tipoDocumento: 'recibo_caja',
      numeroDocumento: 'RC001-001433',
      montoTotal: '120.00'
    }
  };

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        textoCompleto: 'Texto simulado del OCR...',
        datos: datosSimulados[tipoDocumento] || datosSimulados.factura,
        confianza: 0.90
      });
    }, 1500); // Simular delay del OCR
  });
}

module.exports = {
  extraerDatosOCR,
  procesarTextoOCR,
  simularOCR
};

