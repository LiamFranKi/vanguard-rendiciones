import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Rendiciones from './pages/Rendiciones';
import NuevaRendicion from './pages/NuevaRendicion';
import EditarRendicion from './pages/EditarRendicion';
import VerRendicion from './pages/VerRendicion';
import Usuarios from './pages/Usuarios';
import Layout from './components/Layout';
import './App.css';

// Ruta protegida
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Ruta de administrador
const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
      </div>
    );
  }

  if (!user || user.rol !== 'administrador') {
    return <Navigate to="/app/dashboard" replace />;
  }

  return children;
};

function App() {
  return (
    <AuthProvider>
      <Routes>
        {/* Landing page - Página inicial */}
        <Route path="/" element={<Landing />} />
        
        {/* Login */}
        <Route path="/login" element={<Login />} />
        
        {/* Rutas protegidas */}
        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="rendiciones" element={<Rendiciones />} />
          <Route path="rendiciones/nueva" element={<NuevaRendicion />} />
          <Route path="rendiciones/:id/editar" element={<EditarRendicion />} />
          <Route path="rendiciones/:id" element={<VerRendicion />} />
          <Route
            path="usuarios"
            element={
              <AdminRoute>
                <Usuarios />
              </AdminRoute>
            }
          />
        </Route>
        
        {/* Redirect antiguas rutas a /app para compatibilidad */}
        <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
        <Route path="/rendiciones/*" element={<Navigate to="/app/rendiciones" replace />} />
        <Route path="/usuarios" element={<Navigate to="/app/usuarios" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;

