import React from 'react';
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationToggle from './NotificationToggle';
import './Layout.css';

const Layout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => {
    // Verificar si la ruta actual coincide con el path (con o sin /app/)
    const currentPath = location.pathname;
    if (currentPath === path || currentPath === `/app${path}`) {
      return 'active';
    }
    // Para rutas que empiezan con /rendiciones
    if (path === '/rendiciones' && (currentPath.startsWith('/rendiciones') || currentPath.startsWith('/app/rendiciones'))) {
      return 'active';
    }
    return '';
  };

  return (
    <div className="layout">
      <nav className="navbar">
        <div className="navbar-brand">
          <h2>📊 Sistema de Rendiciones</h2>
        </div>
        <div className="navbar-menu">
          <Link to="/app/dashboard" className={`nav-link ${isActive('/app/dashboard') || location.pathname === '/app' ? 'active' : ''}`}>
            Dashboard
          </Link>
          <Link to="/app/rendiciones" className={`nav-link ${isActive('/app/rendiciones') || location.pathname.startsWith('/app/rendiciones') ? 'active' : ''}`}>
            📋 Ver Rendiciones
          </Link>
          {user?.rol === 'administrador' && (
            <Link to="/app/usuarios" className={`nav-link ${isActive('/app/usuarios') ? 'active' : ''}`}>
              Usuarios
            </Link>
          )}
        </div>
        <div className="navbar-user">
          <NotificationToggle />
          <span className="user-name">{user?.nombres} {user?.apellidos}</span>
          <button onClick={handleLogout} className="btn-logout">
            Salir
          </button>
        </div>
      </nav>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;

