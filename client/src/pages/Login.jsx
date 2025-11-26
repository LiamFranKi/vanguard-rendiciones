import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Login.css';

const Login = () => {
  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      navigate('/app/dashboard');
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!dni || !password) {
      return;
    }

    setLoading(true);
    const result = await login(dni, password);
    setLoading(false);

    if (result.success) {
      navigate('/app/dashboard');
    }
  };

  return (
    <div className="login-container">
      <Link to="/" className="login-back-link">
        ← Volver al inicio
      </Link>
      <div className="login-card">
        <div className="login-header">
          <h1>📄 Sistema de Rendiciones</h1>
          <p>Inicia sesión con tu DNI</p>
        </div>
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="dni">DNI</label>
            <input
              id="dni"
              type="text"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              placeholder="Ingresa tu DNI"
              required
              autoComplete="username"
              maxLength={20}
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ingresa tu contraseña"
              required
              autoComplete="current-password"
            />
          </div>
          <button
            type="submit"
            className="btn-login"
            disabled={loading || !dni || !password}
          >
            {loading ? 'Iniciando sesión...' : 'Iniciar Sesión'}
          </button>
        </form>
        <div className="login-footer">
          <p>La contraseña inicial es tu DNI</p>
        </div>
      </div>
    </div>
  );
};

export default Login;

