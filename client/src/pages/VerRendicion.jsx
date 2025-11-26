import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import Swal from 'sweetalert2';
import './Rendiciones.css';

const VerRendicion = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rendicion, setRendicion] = useState(null);
  const [documentos, setDocumentos] = useState([]);
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    const cargarRendicion = async () => {
      try {
        const response = await api.get(`/rendiciones/${id}`);
        setRendicion(response.data.rendicion);
        setDocumentos(response.data.documentos || []);
      } catch (error) {
        console.error('Error cargando rendición:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.message || 'No se pudo cargar la rendición',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          background: '#ef4444',
          color: '#ffffff'
        });
        navigate('/app/rendiciones');
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      cargarRendicion();
    }
  }, [id, navigate]);

  const handleMarcarComoProcesada = async () => {
    if (procesando) return;

    const result = await Swal.fire({
      title: '¿Marcar como Procesada?',
      text: 'Esta acción cambiará el estado de la rendición a "Procesada" y se enviarán notificaciones al usuario.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, Marcar como Procesada',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#10b981',
      cancelButtonColor: '#6b7280'
    });

    if (!result.isConfirmed) return;

    setProcesando(true);
    try {
      await api.patch(`/rendiciones/${id}/estado`, { estado: 'procesada' });
      
      Swal.fire({
        icon: 'success',
        title: '¡Procesada!',
        text: 'La rendición ha sido marcada como procesada exitosamente.',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: '#10b981',
        color: '#ffffff'
      });

      // Redirigir al dashboard después de un breve delay
      setTimeout(() => {
        navigate('/app/dashboard');
      }, 1500);
    } catch (error) {
      console.error('Error procesando rendición:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: error.response?.data?.message || 'Error al procesar la rendición',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
      setProcesando(false);
    }
  };

  const handleGenerarReporte = async (formato) => {
    try {
      const endpoint = formato === 'pdf' 
        ? `/reportes/pdf/${id}`
        : `/reportes/excel/${id}`;

      const response = await api.get(endpoint, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rendicion-${id}.${formato === 'pdf' ? 'pdf' : 'xlsx'}`);
      document.body.appendChild(link);
      link.click();
      link.remove();

      Swal.fire({
        icon: 'success',
        title: '¡Reporte generado!',
        text: `El reporte ${formato.toUpperCase()} se está descargando`,
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        background: '#10b981',
        color: '#ffffff'
      });
    } catch (error) {
      console.error('Error generando reporte:', error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Error al generar el reporte',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        background: '#ef4444',
        color: '#ffffff'
      });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-PE');
  };

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>;
  }

  if (!rendicion) {
    return (
      <div className="empty-state">
        <h2>Rendición no encontrada</h2>
        <button onClick={() => navigate('/rendiciones')} className="btn-primary">
          Volver a Rendiciones
        </button>
      </div>
    );
  }

  const totalFinal = documentos.reduce((sum, doc) => sum + parseFloat(doc.monto_total || 0), 0);
  const puedeEditar = user?.rol === 'administrador' || user?.rol === 'contador' || rendicion.usuario_id === user?.id;

  return (
    <div className="rendiciones-page">
      <div className="page-header">
        <div>
          <button 
            onClick={() => navigate('/app/rendiciones')}
            style={{
              background: 'none',
              border: 'none',
              color: '#3b82f6',
              cursor: 'pointer',
              fontSize: '1rem',
              marginBottom: '0.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
          >
            ← Volver
          </button>
          <h1>Detalles de la Rendición</h1>
          <p style={{ color: '#6b7280', marginTop: '0.5rem' }}>
            Fecha: {formatDate(rendicion.fecha_rendicion)}
            {rendicion.estado && (
              <span className={`status-badge ${rendicion.estado}`} style={{ marginLeft: '1rem' }}>
                {rendicion.estado === 'pendiente' ? '⏳ Pendiente' : '✅ Procesada'}
              </span>
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {/* Botón "Marcar como Procesada" solo para Contador y solo si está pendiente */}
          {user?.rol === 'contador' && rendicion?.estado === 'pendiente' && (
            <button
              onClick={handleMarcarComoProcesada}
              disabled={procesando}
              className="btn-primary"
              style={{
                background: '#10b981',
                color: 'white',
                border: 'none',
                padding: '0.5rem 1rem',
                borderRadius: '6px',
                cursor: procesando ? 'not-allowed' : 'pointer',
                opacity: procesando ? 0.6 : 1,
                fontWeight: '500',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              {procesando ? '⏳ Procesando...' : '✅ Marcar como Procesada'}
            </button>
          )}
          {puedeEditar && (
            <button
              onClick={() => navigate(`/app/rendiciones/${id}/editar`)}
              className="btn-primary"
            >
              ✏️ Editar
            </button>
          )}
          <button
            onClick={() => handleGenerarReporte('pdf')}
            className="btn-secondary"
          >
            📄 PDF
          </button>
          <button
            onClick={() => handleGenerarReporte('excel')}
            className="btn-secondary"
          >
            📊 Excel
          </button>
        </div>
      </div>

      {/* Información de la rendición */}
      <div className="section-card" style={{ marginBottom: '1.5rem' }}>
        <h2>Información General</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
          <div>
            <strong>Fecha de Rendición:</strong>
            <p>{formatDate(rendicion.fecha_rendicion)}</p>
          </div>
          <div>
            <strong>Estado:</strong>
            <p>
              <span className={`status-badge ${rendicion.estado}`}>
                {rendicion.estado === 'pendiente' ? '⏳ Pendiente' : '✅ Procesada'}
              </span>
            </p>
          </div>
          <div>
            <strong>Total de Documentos:</strong>
            <p>{documentos.length}</p>
          </div>
          <div>
            <strong>Monto Total:</strong>
            <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#10b981' }}>
              S/ {totalFinal.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabla de documentos */}
      {documentos.length > 0 ? (
        <div className="section-card">
          <h2>Documentos ({documentos.length})</h2>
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
                {documentos.map((doc, index) => {
                  const fecha = doc.fecha_facturacion ? formatDate(doc.fecha_facturacion) : '-';
                  return (
                    <tr key={doc.id}>
                      <td>{index + 1}</td>
                      <td>{fecha}</td>
                      <td>{doc.detalle_concepto || '-'}</td>
                      <td>{doc.ruc_empresa || '-'}</td>
                      <td>{doc.tipo_documento ? doc.tipo_documento.replace('_', ' ') : '-'}</td>
                      <td>{doc.numero_documento || '-'}</td>
                      <td>S/ {parseFloat(doc.monto_total || 0).toFixed(2)}</td>
                      <td>
                        {doc.imagen_url && (
                          <button
                            onClick={() => {
                              // Construir URL completa de la imagen
                              let imageUrl = doc.imagen_url;
                              // La imagen_url viene como "/documentos/filename.jpg" desde la BD
                              // Se puede servir desde /documentos/ o /uploads/documentos/ (ambas funcionan)
                              if (imageUrl && imageUrl.startsWith('/documentos/')) {
                                // Usar directamente /documentos/ ya que está configurado en server.js
                                imageUrl = imageUrl; // Ya viene correcta
                              } else if (imageUrl && !imageUrl.startsWith('/uploads') && !imageUrl.startsWith('http')) {
                                // Si solo tiene el nombre del archivo, construir la ruta completa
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
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ fontWeight: 'bold', background: '#f9fafb' }}>
                  <td colSpan="7" style={{ textAlign: 'center' }}>TOTAL:</td>
                  <td style={{ textAlign: 'center' }}>
                    S/ {totalFinal.toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <div className="empty-state">
          <p>No hay documentos en esta rendición</p>
        </div>
      )}
    </div>
  );
};

export default VerRendicion;

