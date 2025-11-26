import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalRendiciones: 0,
    totalDocumentos: 0,
    totalMesActual: 0,
    totalGeneral: 0,
    pendientes: 0,
    procesadas: 0,
    mesActual: '',
    añoActual: ''
  });
  const [rendicionesPendientes, setRendicionesPendientes] = useState([]);
  const [rendicionesProcesadas, setRendicionesProcesadas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pendientes'); // Para contador

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Obtener estadísticas
      const statsResponse = await api.get('/rendiciones/stats/dashboard');
      setStats(statsResponse.data);

      // Si es contador o admin, obtener rendiciones pendientes y procesadas
      if (user?.rol === 'contador' || user?.rol === 'administrador') {
        const pendientesResponse = await api.get('/rendiciones/estado/pendiente');
        setRendicionesPendientes(pendientesResponse.data);

        const procesadasResponse = await api.get('/rendiciones/estado/procesada');
        setRendicionesProcesadas(procesadasResponse.data);
      }
    } catch (error) {
      console.error('Error obteniendo datos del dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const nombresMeses = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  const mesActualNombre = nombresMeses[stats.mesActual - 1] || '';

  if (loading) {
    return <div className="loading-container"><div className="spinner"></div></div>;
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Bienvenido, {user?.nombres}</h1>
        <p>Panel de control del Sistema de Rendiciones</p>
      </div>

      {/* Estadísticas principales - 4 cuadritos */}
      <div className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon">📋</div>
          <div className="stat-info">
            <h3>{stats.totalRendiciones}</h3>
            <p>Rendiciones</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💼</div>
          <div className="stat-info">
            <h3>{stats.totalDocumentos}</h3>
            <p>Documentos</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <h3>S/ {stats.totalMesActual.toFixed(2)}</h3>
            <p>Total {mesActualNombre}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">💰</div>
          <div className="stat-info">
            <h3>S/ {stats.totalGeneral.toFixed(2)}</h3>
            <p>Total Rendido</p>
          </div>
        </div>
      </div>

      {/* Secciones para Contador y Admin: Pendientes y Procesadas */}
      {(user?.rol === 'contador' || user?.rol === 'administrador') && (
        <div className="rendiciones-sections">
          <div className="tabs-container">
            <button
              className={`tab-button ${activeTab === 'pendientes' ? 'active' : ''}`}
              onClick={() => setActiveTab('pendientes')}
            >
              Rendiciones Pendientes ({stats.pendientes})
            </button>
            <button
              className={`tab-button ${activeTab === 'procesadas' ? 'active' : ''}`}
              onClick={() => setActiveTab('procesadas')}
            >
              Rendiciones Procesadas ({stats.procesadas})
            </button>
          </div>

          <div className="rendiciones-list">
            {activeTab === 'pendientes' ? (
              rendicionesPendientes.length === 0 ? (
                <div className="empty-state-small">
                  <p>No hay rendiciones pendientes</p>
                </div>
              ) : (
                <div className="rendiciones-grid-small">
                  {rendicionesPendientes.map((rendicion) => (
                    <RendicionCard
                      key={rendicion.id}
                      rendicion={rendicion}
                      onEstadoChange={fetchDashboardData}
                      userRole={user?.rol}
                    />
                  ))}
                </div>
              )
            ) : (
              rendicionesProcesadas.length === 0 ? (
                <div className="empty-state-small">
                  <p>No hay rendiciones procesadas</p>
                </div>
              ) : (
                <div className="rendiciones-grid-small">
                  {rendicionesProcesadas.map((rendicion) => (
                    <RendicionCard
                      key={rendicion.id}
                      rendicion={rendicion}
                      onEstadoChange={fetchDashboardData}
                      userRole={user?.rol}
                    />
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Acciones rápidas */}
      <div className="dashboard-actions">
        <Link to="/app/rendiciones/nueva" className="action-card primary">
          <span className="action-icon">➕</span>
          <h3>Nueva Rendición</h3>
          <p>Crear una nueva rendición de gastos</p>
        </Link>
        <Link to="/app/rendiciones" className="action-card">
          <span className="action-icon">📊</span>
          <h3>Ver Rendiciones</h3>
          <p>Consultar todas las rendiciones</p>
        </Link>
      </div>
    </div>
  );
};

// Componente para tarjeta de rendición en el dashboard
const RendicionCard = ({ rendicion, onEstadoChange, userRole }) => {
  const [changingState, setChangingState] = React.useState(false);
  const navigate = useNavigate();

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-PE');
  };

  const handleChangeEstado = async () => {
    if (!changingState) {
      setChangingState(true);
      try {
        const nuevoEstado = rendicion.estado === 'pendiente' ? 'procesada' : 'pendiente';
        await api.patch(`/rendiciones/${rendicion.id}/estado`, { estado: nuevoEstado });
        
        if (onEstadoChange) {
          onEstadoChange();
        }
      } catch (error) {
        console.error('Error cambiando estado:', error);
      } finally {
        setChangingState(false);
      }
    }
  };

  const handleVerRendicion = () => {
    navigate(`/app/rendiciones/${rendicion.id}`);
  };

  return (
    <div className={`rendicion-card-small ${rendicion.estado}`}>
      <div className="rendicion-header-small">
        <h4>Rendición del {formatDate(rendicion.fecha_rendicion)}</h4>
        <span className={`status-badge ${rendicion.estado}`}>
          {rendicion.estado === 'pendiente' ? '⏳ Pendiente' : '✅ Procesada'}
        </span>
      </div>
      <div className="rendicion-info-small">
        <p><strong>Usuario:</strong> {rendicion.nombres} {rendicion.apellidos}</p>
        <p><strong>Documentos:</strong> {rendicion.total_documentos || 0}</p>
        <p><strong>Total:</strong> S/ {parseFloat(rendicion.monto_total || 0).toFixed(2)}</p>
      </div>
      <div className="rendicion-actions-small">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            onClick={handleVerRendicion}
            className="btn-view-rendicion"
          >
            👁️ Ver Rendición
          </button>
          {(userRole === 'contador' || userRole === 'administrador') && (
            <button
              onClick={handleChangeEstado}
              disabled={changingState}
              className={`btn-change-state ${rendicion.estado}`}
            >
              {changingState ? 'Procesando...' : 
               rendicion.estado === 'pendiente' ? '✅ Marcar como Procesada' : '⏳ Marcar como Pendiente'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
