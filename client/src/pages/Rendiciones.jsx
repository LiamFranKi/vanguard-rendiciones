import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import Swal from 'sweetalert2';
import './Rendiciones.css';

const Rendiciones = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [rendiciones, setRendiciones] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [search, setSearch] = useState('');
  const [estado, setEstado] = useState('');
  const [fechaDesde, setFechaDesde] = useState('');
  const [fechaHasta, setFechaHasta] = useState('');
  
  // Paginación
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false
  });

  useEffect(() => {
    fetchRendiciones();
  }, [pagination.page, estado, fechaDesde, fechaHasta]);

  const fetchRendiciones = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString()
      });

      // Agregar filtros solo si tienen valor
      if (search.trim()) {
        params.append('search', search.trim());
      }
      if (estado) {
        params.append('estado', estado);
      }
      if (fechaDesde) {
        params.append('fechaDesde', fechaDesde);
      }
      if (fechaHasta) {
        params.append('fechaHasta', fechaHasta);
      }

      const response = await api.get(`/rendiciones?${params.toString()}`);
      
      // La respuesta ahora tiene { rendiciones: [], pagination: {} }
      if (response.data.rendiciones) {
        setRendiciones(response.data.rendiciones);
        setPagination(response.data.pagination);
      } else {
        // Compatibilidad con respuesta antigua (sin paginación)
        setRendiciones(response.data);
      }
    } catch (error) {
      console.error('Error obteniendo rendiciones:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 })); // Resetear a página 1 al buscar
    fetchRendiciones();
  };

  const handleClearFilters = () => {
    setSearch('');
    setEstado('');
    setFechaDesde('');
    setFechaHasta('');
    setPagination(prev => ({ ...prev, page: 1 }));
  };

  const handleGenerarReporte = async (rendicionId, formato) => {
    try {
      const endpoint = formato === 'pdf' 
        ? `/reportes/pdf/${rendicionId}`
        : `/reportes/excel/${rendicionId}`;

      const response = await api.get(endpoint, {
        responseType: 'blob'
      });

      // Crear URL del blob y descargar
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `rendicion-${rendicionId}.${formato === 'pdf' ? 'pdf' : 'xlsx'}`);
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

  const handleEliminarRendicion = async (rendicionId) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: 'Esta acción eliminará la rendición y todos sus documentos. No se puede deshacer.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#6b7280',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        await api.delete(`/rendiciones/${rendicionId}`);
        
        Swal.fire({
          icon: 'success',
          title: '¡Eliminada!',
          text: 'Rendición eliminada exitosamente',
          toast: true,
          position: 'top-end',
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
          background: '#10b981',
          color: '#ffffff'
        });

        // Recargar la lista de rendiciones
        fetchRendiciones();
      } catch (error) {
        console.error('Error eliminando rendición:', error);
        Swal.fire({
          icon: 'error',
          title: 'Error',
          text: error.response?.data?.message || 'Error al eliminar la rendición',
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

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-PE');
  };

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>;
  }

  const isAdminOrContador = user?.rol === 'administrador' || user?.rol === 'contador';

  return (
    <div className="rendiciones-page">
      <div className="page-header">
        <h1>Rendiciones de Gastos</h1>
        <Link to="/app/rendiciones/nueva" className="btn-primary">
          Nueva Rendición
        </Link>
      </div>

      {/* Filtros de búsqueda */}
      <div className="filters-container" style={{ 
        background: '#ffffff', 
        padding: '1.5rem', 
        borderRadius: '8px', 
        marginBottom: '1.5rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
          {/* Búsqueda por nombre/DI (solo admin/contador) */}
          {isAdminOrContador && (
            <div>
              <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
                🔍 Buscar usuario
              </label>
              <input
                type="text"
                placeholder="Nombre o DNI"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  border: '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '0.875rem'
                }}
              />
            </div>
          )}

          {/* Filtro por estado */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
              📊 Estado
            </label>
            <select
              value={estado}
              onChange={(e) => {
                setEstado(e.target.value);
                setPagination(prev => ({ ...prev, page: 1 }));
              }}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '0.875rem'
              }}
            >
              <option value="">Todos</option>
              <option value="pendiente">⏳ Pendiente</option>
              <option value="procesada">✅ Procesada</option>
            </select>
          </div>

          {/* Filtro por fecha desde */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
              📅 Desde
            </label>
            <input
              type="date"
              value={fechaDesde || ''}
              onChange={(e) => {
                // Aceptar cualquier valor sin restricciones durante la escritura
                setFechaDesde(e.target.value);
              }}
              onBlur={(e) => {
                // Solo aplicar filtro cuando el campo pierde el foco y tiene valor válido
                const valor = e.target.value;
                if (valor && valor.match(/^\d{4}-\d{2}-\d{2}$/)) {
                  setPagination(prev => ({ ...prev, page: 1 }));
                }
              }}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '0.875rem'
              }}
            />
          </div>

          {/* Filtro por fecha hasta */}
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500', fontSize: '0.875rem' }}>
              📅 Hasta
            </label>
            <input
              type="date"
              value={fechaHasta || ''}
              onChange={(e) => {
                // Aceptar cualquier valor sin restricciones durante la escritura
                setFechaHasta(e.target.value);
              }}
              onBlur={(e) => {
                // Solo aplicar filtro cuando el campo pierde el foco y tiene valor válido
                const valor = e.target.value;
                if (valor && valor.match(/^\d{4}-\d{2}-\d{2}$/)) {
                  setPagination(prev => ({ ...prev, page: 1 }));
                }
              }}
              style={{
                width: '100%',
                padding: '0.5rem',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '0.875rem'
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          {(search || estado || fechaDesde || fechaHasta) && (
            <button
              onClick={handleClearFilters}
              style={{
                padding: '0.5rem 1rem',
                background: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}
            >
              🗑️ Limpiar filtros
            </button>
          )}
          {isAdminOrContador && (
            <button
              onClick={handleSearch}
              style={{
                padding: '0.5rem 1rem',
                background: '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '500'
              }}
            >
              🔍 Buscar
            </button>
          )}
        </div>
      </div>

      {/* Información de resultados */}
      {pagination.total > 0 && (
        <div style={{ 
          marginBottom: '1rem', 
          padding: '0.75rem', 
          background: '#f3f4f6', 
          borderRadius: '6px',
          fontSize: '0.875rem',
          color: '#4b5563'
        }}>
          Mostrando {rendiciones.length} de {pagination.total} rendiciones
        </div>
      )}

      {rendiciones.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h2>No hay rendiciones aún</h2>
          <p>Crea tu primera rendición de gastos para comenzar</p>
          <Link to="/rendiciones/nueva" className="btn-primary">
            Crear Rendición
          </Link>
        </div>
      ) : (
        <div className="rendiciones-grid">
          {rendiciones.map((rendicion) => (
            <div key={rendicion.id} className="rendicion-card">
              <div className="rendicion-header">
                <div>
                  <h3>Rendición del {formatDate(rendicion.fecha_rendicion)}</h3>
                  {(user?.rol === 'administrador' || user?.rol === 'contador') && (
                    <p className="user-info">
                      {rendicion.nombres} {rendicion.apellidos} - {rendicion.dni}
                    </p>
                  )}
                  {rendicion.estado && (
                    <span className={`status-badge-card ${rendicion.estado}`}>
                      {rendicion.estado === 'pendiente' ? '⏳ Pendiente' : '✅ Procesada'}
                    </span>
                  )}
                </div>
              </div>
              {(user?.rol === 'contador' || user?.rol === 'administrador') && rendicion.estado && (
                <div style={{ marginBottom: '0.75rem', padding: '0.5rem', background: '#f9fafb', borderRadius: '6px' }}>
                  <button
                    onClick={async () => {
                      try {
                        const nuevoEstado = rendicion.estado === 'pendiente' ? 'procesada' : 'pendiente';
                        await api.patch(`/rendiciones/${rendicion.id}/estado`, { estado: nuevoEstado });
                        fetchRendiciones();
                        Swal.fire({
                          icon: 'success',
                          title: 'Estado actualizado',
                          text: `Rendición marcada como ${nuevoEstado}`,
                          toast: true,
                          position: 'top-end',
                          showConfirmButton: false,
                          timer: 3000,
                          background: '#10b981',
                          color: '#ffffff'
                        });
                      } catch (error) {
                        console.error('Error cambiando estado:', error);
                        Swal.fire({
                          icon: 'error',
                          title: 'Error',
                          text: error.response?.data?.message || 'Error al cambiar el estado',
                          toast: true,
                          position: 'top-end',
                          showConfirmButton: false,
                          timer: 3000,
                          background: '#ef4444',
                          color: '#ffffff'
                        });
                      }
                    }}
                    className={`btn-change-estado ${rendicion.estado}`}
                    style={{
                      width: '100%',
                      padding: '0.5rem 1rem',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '500',
                      fontSize: '0.875rem'
                    }}
                  >
                    {rendicion.estado === 'pendiente' ? '✅ Marcar como Procesada' : '⏳ Marcar como Pendiente'}
                  </button>
                </div>
              )}
              <div className="rendicion-stats">
                <div className="stat-item">
                  <span className="stat-label">Documentos:</span>
                  <span className="stat-value">{rendicion.total_documentos || 0}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Total:</span>
                  <span className="stat-value">S/ {parseFloat(rendicion.monto_total || 0).toFixed(2)}</span>
                </div>
              </div>
              <div className="rendicion-actions">
                <button
                  onClick={() => navigate(`/app/rendiciones/${rendicion.id}/editar`)}
                  className="btn-view"
                  style={{ marginRight: '8px' }}
                >
                  ✏️ Editar
                </button>
                <button
                  onClick={() => navigate(`/app/rendiciones/${rendicion.id}`)}
                  className="btn-view"
                >
                  Ver Detalles
                </button>
                <div className="report-buttons">
                  {(rendicion.total_documentos > 0 || rendicion.monto_total > 0) && (
                    <>
                      <button
                        onClick={() => handleGenerarReporte(rendicion.id, 'pdf')}
                        className="btn-report pdf"
                        title="Descargar PDF"
                      >
                        📄 PDF
                      </button>
                      <button
                        onClick={() => handleGenerarReporte(rendicion.id, 'excel')}
                        className="btn-report excel"
                        title="Descargar Excel"
                      >
                        📊 Excel
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => handleEliminarRendicion(rendicion.id)}
                    className="btn-report delete"
                    title="Eliminar rendición"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Controles de paginación */}
      {pagination.totalPages > 1 && (
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          gap: '1rem',
          marginTop: '2rem',
          padding: '1rem',
          background: '#ffffff',
          borderRadius: '8px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
        }}>
          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page - 1 }))}
            disabled={!pagination.hasPrevPage}
            style={{
              padding: '0.5rem 1rem',
              background: pagination.hasPrevPage ? '#3b82f6' : '#e5e7eb',
              color: pagination.hasPrevPage ? 'white' : '#9ca3af',
              border: 'none',
              borderRadius: '6px',
              cursor: pagination.hasPrevPage ? 'pointer' : 'not-allowed',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}
          >
            ⬅️ Anterior
          </button>

          <span style={{ fontSize: '0.875rem', color: '#4b5563' }}>
            Página {pagination.page} de {pagination.totalPages}
          </span>

          <button
            onClick={() => setPagination(prev => ({ ...prev, page: prev.page + 1 }))}
            disabled={!pagination.hasNextPage}
            style={{
              padding: '0.5rem 1rem',
              background: pagination.hasNextPage ? '#3b82f6' : '#e5e7eb',
              color: pagination.hasNextPage ? 'white' : '#9ca3af',
              border: 'none',
              borderRadius: '6px',
              cursor: pagination.hasNextPage ? 'pointer' : 'not-allowed',
              fontSize: '0.875rem',
              fontWeight: '500'
            }}
          >
            Siguiente ➡️
          </button>
        </div>
      )}
    </div>
  );
};

export default Rendiciones;

