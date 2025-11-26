import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Landing.css';

const Landing = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  // Si el usuario ya está logueado, redirigir al dashboard
  useEffect(() => {
    if (!loading && user) {
      navigate('/app/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div className="landing-page">
      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-content">
          <div className="landing-icon">📄</div>
          <h1 className="landing-title">
            Sistema de Rendición de Gastos
          </h1>
          <p className="landing-subtitle">
            La solución más avanzada para gestionar tus gastos empresariales.
            Digitaliza, procesa y reporta tus documentos de forma inteligente.
          </p>
          
          <div className="landing-cta">
            <Link to="/login" className="btn-landing-primary">
              Iniciar Sesión
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="landing-features">
        <div className="landing-container">
          <h2 className="section-title">Características Principales</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">📸</span>
              </div>
              <h3 className="feature-title">Captura Inteligente</h3>
              <p className="feature-description">
                Captura documentos desde tu móvil o escanea desde tu PC. 
                Soporta múltiples formatos de imagen.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">🤖</span>
              </div>
              <h3 className="feature-title">Reconocimiento OCR</h3>
              <p className="feature-description">
                Tecnología de reconocimiento óptico de caracteres que extrae 
                automáticamente los datos de tus documentos.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">📄</span>
              </div>
              <h3 className="feature-title">Reportes Automáticos</h3>
              <p className="feature-description">
                Genera reportes en PDF y Excel de forma instantánea. 
                Incluye firmas digitales y totales calculados.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">⚡</span>
              </div>
              <h3 className="feature-title">Procesamiento Rápido</h3>
              <p className="feature-description">
                Procesa múltiples documentos en segundos. 
                Ahorra tiempo y aumenta tu productividad.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">🔔</span>
              </div>
              <h3 className="feature-title">Notificaciones</h3>
              <p className="feature-description">
                Recibe notificaciones en tiempo real sobre el estado 
                de tus rendiciones vía push y email.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <span className="feature-icon">📱</span>
              </div>
              <h3 className="feature-title">Multiplataforma</h3>
              <p className="feature-description">
                Accede desde cualquier dispositivo. Instala como PWA 
                y trabaja offline cuando lo necesites.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="landing-benefits">
        <div className="landing-container">
          <h2 className="section-title">Beneficios</h2>
          <div className="benefits-list">
            <div className="benefit-item">
              <span className="benefit-check">✓</span>
              <div className="benefit-content">
                <h3>Automatización Completa</h3>
                <p>Reduce el tiempo de procesamiento de documentos en un 90%</p>
              </div>
            </div>
            <div className="benefit-item">
              <span className="benefit-check">✓</span>
              <div className="benefit-content">
                <h3>Mayor Precisión</h3>
                <p>Elimina errores manuales con validación inteligente de datos</p>
              </div>
            </div>
            <div className="benefit-item">
              <span className="benefit-check">✓</span>
              <div className="benefit-content">
                <h3>Control Total</h3>
                <p>Gestiona el flujo completo desde la captura hasta la aprobación</p>
              </div>
            </div>
            <div className="benefit-item">
              <span className="benefit-check">✓</span>
              <div className="benefit-content">
                <h3>Seguridad Garantizada</h3>
                <p>Tus datos están protegidos con encriptación y acceso controlado</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta-section">
        <div className="landing-container">
          <h2 className="cta-title">¿Listo para comenzar?</h2>
          <p className="cta-subtitle">
            Únete a empresas que ya están optimizando su gestión de gastos
          </p>
          <Link to="/login" className="btn-landing-secondary">
            Acceder al Sistema
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-container">
          <p>© 2025 Sistema de Rendiciones. Todos los derechos reservados.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
