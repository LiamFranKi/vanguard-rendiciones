import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ImageCapture from '../components/ImageCapture';
import VoiceInput from '../components/VoiceInput';
import api from '../utils/api';
import Swal from 'sweetalert2';
import './NuevaRendicion.css';

const NuevaRendicion = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tipoDocumento, setTipoDocumento] = useState('factura');
  const [capturedImage, setCapturedImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [processingOCR, setProcessingOCR] = useState(false);
  const [rendicionId, setRendicionId] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [currentDocumento, setCurrentDocumento] = useState(null);
  const [editingDocumento, setEditingDocumento] = useState(null);
  const [editingDocumentoId, setEditingDocumentoId] = useState(null); // Para editar documento existente
  const [imageCaptureKey, setImageCaptureKey] = useState(0); // Para forzar reset de ImageCapture

  const tiposDocumento = [
    { value: 'factura', label: 'Factura' },
    { value: 'boleta_venta', label: 'Boleta de Venta' },
    { value: 'recibo_caja', label: 'Recibo de Caja' },
    { value: 'recibo', label: 'Recibo' },
    { value: 'recibo_honorario', label: 'Recibo por Honorario' },
    { value: 'libre', label: 'Libre' }
  ];

  // NO crear rendición automáticamente - se creará al guardar el primer documento

  const handleImageCapture = (imageDataUrl, file) => {
    setCapturedImage(imageDataUrl);
    setImageFile(file);
    setCurrentDocumento(null);
    setEditingDocumento(null);
  };

  const procesarOCR = async () => {
    if (!capturedImage || !imageFile) {
      Swal.fire({
        icon: 'warning',
        title: 'Advertencia',
        text: 'Primero debes capturar o seleccionar una imagen',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#f59e0b',
        color: '#ffffff'
      });
      return;
    }

    // No necesitamos rendicionId para procesar OCR

    setProcessingOCR(true);
    try {
      const formData = new FormData();
      formData.append('imagen', imageFile);
      formData.append('tipoDocumento', tipoDocumento);

      // Usar la nueva ruta que no requiere rendicionId
      const response = await api.post(
        `/rendiciones/ocr`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );

      const datosOCR = response.data.datosOCR;
      
      // Convertir fecha de DD/MM/YYYY a YYYY-MM-DD para el input date
      let fechaParaInput = '';
      if (datosOCR.fechaFacturacion) {
        // Si viene en formato DD/MM/YYYY, convertir a YYYY-MM-DD
        const fechaParts = datosOCR.fechaFacturacion.split('/');
        if (fechaParts.length === 3) {
          // DD/MM/YYYY -> YYYY-MM-DD
          fechaParaInput = `${fechaParts[2]}-${fechaParts[1]}-${fechaParts[0]}`;
        } else {
          // Si ya está en formato YYYY-MM-DD, usarlo directamente
          fechaParaInput = datosOCR.fechaFacturacion;
        }
      }
      
      setCurrentDocumento({
        ...datosOCR,
        imagenUrl: response.data.imagenUrl
      });
      
      // Guardar fecha en formato para el input date
      setEditingDocumento({ 
        ...datosOCR,
        fechaFacturacion: fechaParaInput || datosOCR.fechaFacturacion
      });

      Swal.fire({
        icon: 'success',
        title: 'OCR completado',
        text: 'Datos extraídos correctamente. Revisa y edita los campos si es necesario.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: '#10b981',
        color: '#ffffff'
      });
    } catch (error) {
      console.error('Error procesando OCR:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || 'Error al procesar la imagen con OCR',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
    } finally {
      setProcessingOCR(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setEditingDocumento(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const editarDocumento = (documento) => {
    // Convertir fecha de formato BD (YYYY-MM-DD) a formato input (YYYY-MM-DD)
    let fechaParaInput = '';
    if (documento.fecha_facturacion) {
      if (documento.fecha_facturacion.includes('/')) {
        // Si viene en DD/MM/YYYY, convertir
        const fechaParts = documento.fecha_facturacion.split('/');
        if (fechaParts.length === 3) {
          fechaParaInput = `${fechaParts[2]}-${fechaParts[1]}-${fechaParts[0]}`;
        }
      } else {
        // Ya está en YYYY-MM-DD
        fechaParaInput = documento.fecha_facturacion.split('T')[0];
      }
    }

    setEditingDocumentoId(documento.id);
    setEditingDocumento({
      fechaFacturacion: fechaParaInput || '',
      rucEmpresa: documento.ruc_empresa || '',
      detalleConcepto: documento.detalle_concepto || '',
      tipoDocumento: documento.tipo_documento || 'factura',
      numeroDocumento: documento.numero_documento || '',
      montoTotal: documento.monto_total || ''
    });
    setTipoDocumento(documento.tipo_documento || 'factura');
    setCapturedImage(null);
    setImageFile(null);
    setCurrentDocumento(null);
    // Forzar reset del componente ImageCapture
    setImageCaptureKey(prev => prev + 1);
    
    // Scroll al formulario de edición
    setTimeout(() => {
      const formElement = document.querySelector('.form-grid');
      if (formElement) {
        formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const eliminarDocumento = async (documentoId) => {
    const result = await Swal.fire({
      title: '¿Eliminar documento?',
      text: 'Esta acción no se puede deshacer',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280'
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/rendiciones/documentos/${documentoId}`);
        setDocumentos(prev => prev.filter(doc => doc.id !== documentoId));
        
        // Si el documento eliminado era el que se estaba editando, limpiar el formulario
        if (editingDocumentoId === documentoId) {
          setEditingDocumento(null);
          setEditingDocumentoId(null);
          setCapturedImage(null);
          setImageFile(null);
          setCurrentDocumento(null);
        }
        
        Swal.fire({
          icon: 'success',
          title: '¡Eliminado!',
          text: 'Documento eliminado exitosamente',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
          background: '#10b981',
          color: '#ffffff'
        });
      } catch (error) {
        console.error('Error eliminando documento:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.message || 'Error al eliminar el documento',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
      }
    }
  };

  const guardarDocumento = async () => {
    if (!editingDocumento) {
      Swal.fire({
        icon: 'warning',
        title: 'Advertencia',
        text: 'No hay datos para guardar',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#f59e0b',
        color: '#ffffff'
      });
      return;
    }

    // Crear rendición si no existe y obtener el ID
    let rendicionIdActual = rendicionId;
    if (!rendicionIdActual) {
      try {
        const response = await api.post('/rendiciones', {
          fechaRendicion: new Date().toISOString().split('T')[0]
        });
        
        // Validar respuesta del servidor
        if (!response || !response.data || !response.data.rendicion || !response.data.rendicion.id) {
          console.error('Respuesta del servidor inválida:', response);
          throw new Error('La respuesta del servidor no contiene el ID de la rendición');
        }
        
        rendicionIdActual = response.data.rendicion.id;
        console.log('✅ Rendición creada con ID:', rendicionIdActual);
        setRendicionId(rendicionIdActual); // Actualizar el estado para futuros documentos
      } catch (error) {
        console.error('Error creando rendición:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.message || 'No se pudo crear la rendición',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
        return;
      }
    }

    // Validar que tenemos un rendicionId válido
    if (!rendicionIdActual) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo obtener el ID de la rendición',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
      return;
    }

    console.log('Guardando documento con rendicionId:', rendicionIdActual);
    
    try {
      // Convertir fecha de YYYY-MM-DD (del input) a DD/MM/YYYY para guardar en BD
      let fechaParaGuardar = editingDocumento.fechaFacturacion;
      if (fechaParaGuardar && fechaParaGuardar.includes('-')) {
        // YYYY-MM-DD -> DD/MM/YYYY
        const fechaParts = fechaParaGuardar.split('-');
        if (fechaParts.length === 3) {
          fechaParaGuardar = `${fechaParts[2]}/${fechaParts[1]}/${fechaParts[0]}`;
        }
      } else if (fechaParaGuardar && fechaParaGuardar.includes('/')) {
        // Ya está en formato DD/MM/YYYY, dejarlo así
        fechaParaGuardar = fechaParaGuardar;
      }
      
      let response;
      if (editingDocumentoId) {
        // Actualizar documento existente
        response = await api.put(`/rendiciones/documentos/${editingDocumentoId}`, {
          tipoDocumento: editingDocumento.tipoDocumento || tipoDocumento,
          fechaFacturacion: fechaParaGuardar,
          rucEmpresa: editingDocumento.rucEmpresa,
          detalleConcepto: editingDocumento.detalleConcepto || '',
          numeroDocumento: editingDocumento.numeroDocumento,
          montoTotal: editingDocumento.montoTotal
        });
      } else {
        // Crear nuevo documento
        response = await api.post(`/rendiciones/${rendicionIdActual}/documentos`, {
          tipoDocumento: editingDocumento.tipoDocumento || tipoDocumento,
          fechaFacturacion: fechaParaGuardar,
          rucEmpresa: editingDocumento.rucEmpresa,
          detalleConcepto: editingDocumento.detalleConcepto || '',
          numeroDocumento: editingDocumento.numeroDocumento,
          montoTotal: editingDocumento.montoTotal,
          imagenUrl: tipoDocumento === 'libre' ? null : (currentDocumento?.imagenUrl || null),
          datosOcr: tipoDocumento === 'libre' ? null : currentDocumento
        });
      }

      if (editingDocumentoId) {
        // Actualizar documento existente
        setDocumentos(prev => prev.map(doc => 
          doc.id === editingDocumentoId ? response.data.documento : doc
        ));
        
        Swal.fire({
          icon: 'success',
          title: '¡Actualizado!',
          text: 'Documento actualizado exitosamente',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
          background: '#10b981',
          color: '#ffffff'
        });
      } else {
        // Crear nuevo documento
        setDocumentos(prev => [...prev, response.data.documento]);
        
        Swal.fire({
          icon: 'success',
          title: '¡Guardado!',
          text: `Documento guardado exitosamente. Puedes agregar más documentos a esta rendición (${documentos.length + 1} documento${documentos.length + 1 > 1 ? 's' : ''}).`,
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 4000,
          timerProgressBar: true,
          background: '#10b981',
          color: '#ffffff'
        });
      }
      
      // Limpiar todo para poder agregar otro documento
      setCurrentDocumento(null);
      setEditingDocumento(null);
      setEditingDocumentoId(null);
      setCapturedImage(null);
      setImageFile(null);
      // Forzar reset del componente ImageCapture
      setImageCaptureKey(prev => prev + 1);
      
      // Scroll automático hacia arriba para ver la grilla (tanto para nuevos como para editados)
      // Usamos requestAnimationFrame para asegurar que el DOM se haya actualizado
      requestAnimationFrame(() => {
        setTimeout(() => {
          // Primero ir al top de la página
          window.scrollTo({ top: 0, behavior: 'smooth' });
          
          // Luego hacer scroll a la grilla si existe
          setTimeout(() => {
            const grillaElement = document.querySelector('.documentos-table');
            if (grillaElement) {
              grillaElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 150);
        }, 100);
      });
    } catch (error) {
      console.error('Error guardando documento:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || 'Error al guardar el documento',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
    }
  };

  const finalizarRendicion = async () => {
    if (!rendicionId || documentos.length === 0) {
      Swal.fire({
        icon: 'warning',
        title: 'No hay documentos',
        text: 'Debes agregar al menos un documento antes de finalizar la rendición',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#f59e0b',
        color: '#ffffff'
      });
      return;
    }

    // Obtener datos actualizados del usuario (incluyendo firma)
    let currentUser = user;
    try {
      const userResponse = await api.get('/usuarios/me');
      currentUser = userResponse.data;
      console.log('🔍 Datos del usuario obtenidos:', currentUser);
      console.log('🔍 firma_url:', currentUser?.firma_url);
      
      // Construir URL completa de la firma para la vista previa
      if (currentUser?.firma_url && !currentUser.firma_url.startsWith('http')) {
        const baseUrl = window.location.origin;
        currentUser.firmaUrlCompleta = `${baseUrl}${currentUser.firma_url}`;
        console.log('🔍 URL completa de firma:', currentUser.firmaUrlCompleta);
      }
    } catch (error) {
      console.error('Error obteniendo datos del usuario:', error);
      // Usar datos del contexto si falla
    }

    // Calcular total
    const totalFinal = documentos.reduce((sum, doc) => sum + parseFloat(doc.monto_total || 0), 0);

    // Crear tabla HTML con los documentos para la vista previa
    const documentosTable = documentos.map((doc, index) => {
      const fecha = doc.fecha_facturacion ? new Date(doc.fecha_facturacion).toLocaleDateString('es-PE') : '-';
      return `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${index + 1}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${fecha}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${doc.detalle_concepto || '-'}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${doc.ruc_empresa || '-'}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${doc.tipo_documento || '-'}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${doc.numero_documento || '-'}</td>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb; text-align: right;">S/ ${parseFloat(doc.monto_total || 0).toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    // Vista previa del reporte
    const previewHTML = `
      <div style="text-align: left; max-width: 800px; margin: 0 auto;">
        <h3 style="text-align: center; margin-bottom: 20px;">Vista Previa del Reporte</h3>
        <div style="margin-bottom: 15px;">
          <p><strong>Fecha del Reporte:</strong> ${new Date().toLocaleDateString('es-PE')}</p>
          <p><strong>Nombre:</strong> ${currentUser?.nombres || ''} ${currentUser?.apellidos || ''}</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
          <thead>
            <tr style="background-color: #f3f4f6;">
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">#</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">Fecha</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">Concepto</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">RUC</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">Tipo</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #d1d5db;">Nro. Doc.</th>
              <th style="padding: 10px; text-align: right; border-bottom: 2px solid #d1d5db;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${documentosTable}
          </tbody>
          <tfoot>
            <tr style="background-color: #f9fafb; font-weight: bold;">
              <td colspan="6" style="padding: 10px; text-align: right; border-top: 2px solid #d1d5db;">TOTAL:</td>
              <td style="padding: 10px; text-align: right; border-top: 2px solid #d1d5db;">S/ ${totalFinal.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
        ${(currentUser?.firma_url || currentUser?.firmaUrl) ? `
          <div style="margin-top: 30px; text-align: right;">
            <p><strong>${currentUser.nombres} ${currentUser.apellidos}</strong></p>
            <img src="${currentUser.firmaUrlCompleta || currentUser.firma_url || currentUser.firmaUrl}" alt="Firma" style="max-width: 200px; max-height: 100px; border: 1px solid #e5e7eb; padding: 5px; background: white;" 
                 onerror="console.error('Error cargando firma desde:', this.src); this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'200\\' height=\\'100\\'%3E%3Ctext x=\\'50%25\\' y=\\'50%25\\' dominant-baseline=\\'middle\\' text-anchor=\\'middle\\' fill=\\'%23999\\'%3EFirma no encontrada%3C/text%3E%3C/svg%3E';" />
          </div>
        ` : `
          <div style="margin-top: 30px; text-align: right;">
            <p><strong>${currentUser?.nombres || ''} ${currentUser?.apellidos || ''}</strong></p>
            <p style="color: #9ca3af; font-style: italic;">Sin firma registrada</p>
          </div>
        `}
      </div>
    `;

    // Mostrar vista previa y confirmar
    const result = await Swal.fire({
      title: '¿Finalizar Rendición?',
      html: previewHTML,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Sí, Finalizar y Enviar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10b981',
      cancelButtonColor: '#6b7280',
      width: '900px',
      customClass: {
        popup: 'swal2-popup-preview'
      }
    });

    if (result.isConfirmed) {
      try {
        // Llamar al endpoint de finalizar
        await api.post(`/rendiciones/${rendicionId}/finalizar`);

        Swal.fire({
          icon: 'success',
          title: '¡Rendición Finalizada!',
          text: 'La rendición ha sido finalizada y se han enviado las notificaciones.',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 4000,
          timerProgressBar: true,
          background: '#10b981',
          color: '#ffffff'
        });

        // Navegar a rendiciones después de un breve delay
        setTimeout(() => {
          navigate('/app/rendiciones');
        }, 1500);
      } catch (error) {
        console.error('Error finalizando rendición:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.message || 'Error al finalizar la rendición',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
      }
    }
  };

  return (
    <div className="nueva-rendicion">
      <div className="page-header">
        <div>
          <h1>Nueva Rendición de Gastos</h1>
          {rendicionId && documentos.length > 0 && (
            <p style={{ color: '#6b7280', marginTop: '0.5rem', fontSize: '0.9rem' }}>
              ✅ Rendición activa • {documentos.length} documento{documentos.length !== 1 ? 's' : ''} guardado{documentos.length !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        <button onClick={finalizarRendicion} className="btn-secondary">
          Finalizar Rendición
        </button>
      </div>

      <div className="rendicion-content">
        {/* Lista de documentos guardados - MOSTRAR ARRIBA */}
        {documentos.length > 0 && (
          <div className="section-card">
            <h2>📋 Documentos Guardados en esta Rendición ({documentos.length})</h2>
            <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.9rem' }}>
              Puedes seguir agregando más documentos. Cuando termines, haz clic en "Finalizar Rendición".
            </p>
            <div className="documentos-table">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Fecha</th>
                    <th>Concepto</th>
                    <th>RUC</th>
                    <th>Tipo</th>
                    <th>Nro. Doc.</th>
                    <th>Total</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {documentos.map((doc, index) => (
                    <tr key={doc.id || index}>
                      <td>{index + 1}</td>
                      <td>{new Date(doc.fecha_facturacion).toLocaleDateString('es-PE')}</td>
                      <td>{doc.detalle_concepto ? (doc.detalle_concepto.length > 40 ? doc.detalle_concepto.substring(0, 40) + '...' : doc.detalle_concepto) : '-'}</td>
                      <td>{doc.ruc_empresa || '-'}</td>
                      <td>{doc.tipo_documento ? doc.tipo_documento.replace('_', ' ') : '-'}</td>
                      <td>{doc.numero_documento || '-'}</td>
                      <td>S/ {parseFloat(doc.monto_total || 0).toFixed(2)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                          {doc.imagen_url && (
                            <button
                              onClick={() => {
                                // La imagen_url viene como "/documentos/filename.jpg" desde la BD
                                // Se puede servir desde /documentos/ (ya configurado en server.js)
                                let imageUrl = doc.imagen_url;
                                // Si no empieza con / o http, agregar /documentos/
                                if (imageUrl && !imageUrl.startsWith('/') && !imageUrl.startsWith('http')) {
                                  imageUrl = `/documentos/${imageUrl}`;
                                }
                                
                                Swal.fire({
                                  title: 'Recibo del Documento',
                                  html: `
                                    <div style="text-align: center;">
                                      <img src="${imageUrl}" 
                                           alt="Recibo" 
                                           style="max-width: 100%; max-height: 70vh; border: 1px solid #e5e7eb; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);" 
                                           onerror="this.onerror=null; this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'400\\' height=\\'300\\'%3E%3Ctext x=\\'50%25\\' y=\\'50%25\\' dominant-baseline=\\'middle\\' text-anchor=\\'middle\\' fill=\\'%23999\\'%3EImagen no encontrada%3C/text%3E%3C/svg%3E';" />
                                    </div>
                                  `,
                                  width: '90%',
                                  showConfirmButton: true,
                                  confirmButtonText: 'Cerrar',
                                  confirmButtonColor: '#3b82f6'
                                });
                              }}
                              className="btn-view-receipt"
                              title="Ver Recibo"
                              style={{
                                padding: '0.4rem 0.6rem',
                                fontSize: '0.85rem',
                                background: '#10b981',
                                color: 'white',
                                border: 'none',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.25rem'
                              }}
                            >
                              📄 Ver Recibo
                            </button>
                          )}
                          <button
                            onClick={() => editarDocumento(doc)}
                            className="btn-edit-small"
                            title="Editar documento"
                            style={{
                              padding: '0.4rem 0.6rem',
                              fontSize: '0.85rem',
                              background: '#3b82f6',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            ✏️ Editar
                          </button>
                          <button
                            onClick={() => eliminarDocumento(doc.id)}
                            className="btn-delete-small"
                            title="Eliminar documento"
                            style={{
                              padding: '0.4rem 0.6rem',
                              fontSize: '0.85rem',
                              background: '#ef4444',
                              color: 'white',
                              border: 'none',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.25rem'
                            }}
                          >
                            🗑️ Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan="7" style={{ textAlign: 'center', fontWeight: 'bold' }}>TOTAL:</td>
                    <td style={{ fontWeight: 'bold', textAlign: 'center' }}>
                      S/ {documentos.reduce((sum, doc) => sum + parseFloat(doc.monto_total || 0), 0).toFixed(2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}

        {/* Botón para agregar nuevo documento - SOLO SE MUESTRA SI HAY DOCUMENTOS GUARDADOS */}
        {documentos.length > 0 && !editingDocumento && !capturedImage && (
          <div className="section-card" style={{ background: '#f0f9ff', border: '2px dashed #3b82f6' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <h2 style={{ margin: 0, color: '#1e40af' }}>➕ Agregar Nuevo Documento</h2>
                <p style={{ color: '#64748b', marginTop: '0.5rem', fontSize: '0.9rem', marginBottom: 0 }}>
                  Haz clic en el botón para comenzar a agregar otro documento a esta rendición
                </p>
              </div>
              <button
                onClick={() => {
                  setCapturedImage(null);
                  setImageFile(null);
                  setCurrentDocumento(null);
                  setEditingDocumento(null);
                  // Forzar reset del componente ImageCapture
                  setImageCaptureKey(prev => prev + 1);
                  // Scroll suave al inicio del formulario
                  setTimeout(() => {
                    document.querySelector('.tipo-documento-selector')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 100);
                }}
                className="btn-primary"
                style={{ fontSize: '1.1rem', padding: '0.75rem 1.5rem' }}
              >
                ➕ Nuevo Documento
              </button>
            </div>
          </div>
        )}

        {/* Selección de tipo de documento */}
        <div className="section-card">
          <h2>1. Seleccionar Tipo de Documento</h2>
          <div className="tipo-documento-selector">
            {tiposDocumento.map(tipo => (
              <button
                key={tipo.value}
                className={`tipo-btn ${tipoDocumento === tipo.value ? 'active' : ''}`}
                onClick={() => {
                  setTipoDocumento(tipo.value);
                  // Mostrar mensaje informativo cuando se selecciona Recibo de Caja
                  if (tipo.value === 'recibo_caja') {
                    console.log('✅ Tipo de documento cambiado a: Recibo de Caja - El OCR usará lógica especial');
                    Swal.fire({
                      icon: 'info',
                      title: 'Modo Recibo de Caja Activado',
                      html: `
                        <div style="text-align: left; font-size: 14px;">
                          <p>El sistema está preparado para leer un <strong>Recibo de Caja</strong>.</p>
                          <p style="margin-top: 10px;">El OCR buscará campos específicos:</p>
                          <ul style="margin-top: 10px; padding-left: 20px;">
                            <li>📅 Fecha cerca de "Fecha:"</li>
                            <li>📝 Concepto después de "Especifique el trámite desarrollado"</li>
                            <li>🆔 DNI del destinatario cerca de "D.N.I."</li>
                            <li>🔢 Número de documento después de "№" o "N°"</li>
                            <li>💰 Monto total "S/. XXX.XX"</li>
                          </ul>
                        </div>
                      `,
                      toast: true,
                      position: 'top-end',
                      showConfirmButton: false,
                      timer: 5000,
                      timerProgressBar: true,
                      background: '#6366f1',
                      color: '#ffffff'
                    });
                  }
                  // Mostrar mensaje informativo cuando se selecciona Recibo por Honorario
                  if (tipo.value === 'recibo_honorario') {
                    console.log('✅ Tipo de documento cambiado a: Recibo por Honorario - El OCR usará lógica especial');
                    Swal.fire({
                      icon: 'info',
                      title: 'Modo Recibo por Honorario Activado',
                      html: `
                        <div style="text-align: left; font-size: 14px;">
                          <p>El sistema está preparado para leer un <strong>Recibo por Honorario</strong>.</p>
                          <p style="margin-top: 10px;">El OCR buscará campos específicos:</p>
                          <ul style="margin-top: 10px; padding-left: 20px;">
                            <li>🆔 RUC en la parte superior del documento</li>
                            <li>📝 Concepto después de "Por concepto de"</li>
                            <li>📅 Fecha después de "Fecha de emisión"</li>
                            <li>🔢 Número de documento después de "Nro:" (ej: E001-51)</li>
                            <li>💰 Monto total en "Total Neto Recibido"</li>
                          </ul>
                        </div>
                      `,
                      toast: true,
                      position: 'top-end',
                      showConfirmButton: false,
                      timer: 5000,
                      timerProgressBar: true,
                      background: '#8b5cf6',
                      color: '#ffffff'
                    });
                  }
                  // Mostrar mensaje informativo cuando se selecciona Libre
                  if (tipo.value === 'libre') {
                    console.log('✅ Tipo de documento cambiado a: Libre - Se mostrará formulario manual');
                    // Limpiar imagen capturada si había una
                    setCapturedImage(null);
                    setImageFile(null);
                    setCurrentDocumento(null);
                    // Mostrar el formulario directamente
                    setEditingDocumento({
                      tipoDocumento: 'libre',
                      fechaFacturacion: '',
                      rucEmpresa: '',
                      detalleConcepto: '',
                      numeroDocumento: '',
                      montoTotal: ''
                    });
                    Swal.fire({
                      icon: 'info',
                      title: 'Modo Libre Activado',
                      html: `
                        <div style="text-align: left; font-size: 14px;">
                          <p>Puedes llenar el formulario <strong>manualmente</strong> sin necesidad de capturar imagen ni procesar OCR.</p>
                          <p style="margin-top: 10px;">Simplemente completa los campos del formulario que aparecerá a continuación.</p>
                        </div>
                      `,
                      toast: true,
                      position: 'top-end',
                      showConfirmButton: false,
                      timer: 4000,
                      timerProgressBar: true,
                      background: '#10b981',
                      color: '#ffffff'
                    });
                  }
                }}
              >
                {tipo.label}
              </button>
            ))}
          </div>
          
          {/* Indicador visual del modo activo */}
          {tipoDocumento === 'recibo_caja' && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: 'white',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem'
            }}>
              <span>📋</span>
              <span><strong>Modo Recibo de Caja Activado:</strong> El OCR usará lógica especial para extraer campos específicos de este tipo de documento.</span>
            </div>
          )}
          {tipoDocumento === 'recibo_honorario' && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #a855f7 100%)',
              color: 'white',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem'
            }}>
              <span>📄</span>
              <span><strong>Modo Recibo por Honorario Activado:</strong> El OCR usará lógica especial para extraer campos específicos de este tipo de documento.</span>
            </div>
          )}
          {tipoDocumento === 'libre' && (
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: 'white',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem'
            }}>
              <span>✏️</span>
              <span><strong>Modo Libre Activado:</strong> Puedes llenar el formulario manualmente sin necesidad de imagen ni OCR.</span>
            </div>
          )}
        </div>

        {/* Captura de imagen - NO mostrar si es modo Libre */}
        {tipoDocumento !== 'libre' && (
          <div className="section-card">
            <h2>{documentos.length > 0 ? `${documentos.length + 2}.` : '2.'} Capturar Imagen del Documento</h2>
            {documentos.length > 0 && (
              <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.85rem' }}>
                💡 Agrega otro documento a esta rendición
              </p>
            )}
            <ImageCapture
              key={imageCaptureKey} // Forzar reset cuando cambia la key
              onImageCapture={handleImageCapture}
              tipoDocumento={tipoDocumento}
            />
          </div>
        )}

        {/* Procesamiento OCR - NO mostrar si es modo Libre */}
        {tipoDocumento !== 'libre' && capturedImage && (
          <div className="section-card">
            <h2>{documentos.length > 0 ? `${documentos.length + 3}.` : '3.'} Procesar con OCR</h2>
            <button
              onClick={procesarOCR}
              className="btn-primary"
              disabled={processingOCR || !capturedImage || !imageFile}
            >
              {processingOCR ? 'Procesando OCR...' : 'Procesar con OCR'}
            </button>
          </div>
        )}

        {/* Edición manual de campos */}
        {editingDocumento && (
          <div className="section-card">
            <h2>
              {tipoDocumento === 'libre' 
                ? (documentos.length > 0 ? `${documentos.length + 2}.` : '2.') + ' Llenar Datos del Documento'
                : (documentos.length > 0 ? `${documentos.length + 4}.` : '4.') + ' Revisar y Editar Datos Extraídos'
              }
            </h2>
            {tipoDocumento === 'libre' && (
              <p style={{ color: '#6b7280', marginBottom: '1rem', fontSize: '0.9rem' }}>
                💡 Completa todos los campos del formulario. La imagen es opcional en modo Libre.
              </p>
            )}
            <div className="form-grid">
              <div className="form-group">
                <label>Fecha de Facturación</label>
                <input
                  type="date"
                  value={editingDocumento.fechaFacturacion || ''}
                  onChange={(e) => handleFieldChange('fechaFacturacion', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>RUC Empresa</label>
                <input
                  type="text"
                  value={editingDocumento.rucEmpresa || ''}
                  onChange={(e) => handleFieldChange('rucEmpresa', e.target.value)}
                  placeholder="Ingresa el RUC"
                  maxLength="11"
                />
                <VoiceInput
                  value={editingDocumento.rucEmpresa || ''}
                  onTextChange={(text) => handleFieldChange('rucEmpresa', text.replace(/\D/g, ''))}
                  placeholder="Dictar RUC"
                />
              </div>
              <div className="form-group full-width">
                <label>Detalle/Concepto</label>
                <textarea
                  value={editingDocumento.detalleConcepto || ''}
                  onChange={(e) => handleFieldChange('detalleConcepto', e.target.value)}
                  placeholder="Descripción del gasto (puedes dictarlo con voz)"
                  rows="3"
                />
                <VoiceInput
                  value={editingDocumento.detalleConcepto || ''}
                  onTextChange={(text) => handleFieldChange('detalleConcepto', text)}
                  placeholder="Dictar concepto"
                />
              </div>
              <div className="form-group">
                <label>Tipo de Documento</label>
                <select
                  value={editingDocumento.tipoDocumento || 'factura'}
                  onChange={(e) => handleFieldChange('tipoDocumento', e.target.value)}
                >
                  {tiposDocumento.map(tipo => (
                    <option key={tipo.value} value={tipo.value}>
                      {tipo.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Número de Documento</label>
                <input
                  type="text"
                  value={editingDocumento.numeroDocumento || ''}
                  onChange={(e) => handleFieldChange('numeroDocumento', e.target.value)}
                  placeholder="Ej: F805-1688940"
                />
                <VoiceInput
                  value={editingDocumento.numeroDocumento || ''}
                  onTextChange={(text) => handleFieldChange('numeroDocumento', text.toUpperCase().replace(/\s+/g, ''))}
                  placeholder="Dictar número"
                />
              </div>
              <div className="form-group">
                <label>Monto Total (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  value={editingDocumento.montoTotal || ''}
                  onChange={(e) => handleFieldChange('montoTotal', e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <button onClick={guardarDocumento} className="btn-primary btn-save">
                {editingDocumentoId ? 'Guardar Cambios' : documentos.length > 0 ? 'Agregar Documento' : 'Guardar Documento'}
              </button>
              {editingDocumentoId && (
                <button 
                  onClick={() => {
                    setEditingDocumento(null);
                    setEditingDocumentoId(null);
                    setCapturedImage(null);
                    setImageFile(null);
                    setCurrentDocumento(null);
                    setImageCaptureKey(prev => prev + 1);
                  }}
                  className="btn-secondary"
                >
                  Cancelar Edición
                </button>
              )}
              {documentos.length > 0 && !editingDocumentoId && (
                <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>
                  Este será el documento #{documentos.length + 1} en esta rendición
                </span>
              )}
              {editingDocumentoId && (
                <span style={{ color: '#3b82f6', fontSize: '0.85rem', fontWeight: '500' }}>
                  ✏️ Editando documento existente
                </span>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default NuevaRendicion;

