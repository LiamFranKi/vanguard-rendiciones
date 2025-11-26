const webpush = require('web-push');
const nodemailer = require('nodemailer');
const pool = require('../database/config');

// Configurar VAPID keys (generar con: npx web-push generate-vapid-keys)
// Estas keys deben estar en el .env
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidEmail = process.env.VAPID_EMAIL || 'mailto:admin@sistema-rendiciones.com';

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(vapidEmail, vapidPublicKey, vapidPrivateKey);
}

// Configurar transporter de email
let emailTransporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
  emailTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT || 587,
    secure: process.env.SMTP_SECURE === 'true', // true para 465, false para otros puertos
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

/**
 * Enviar notificación push a un usuario
 */
async function enviarNotificacionPush(usuarioId, payload) {
  try {
    // Obtener suscripciones del usuario
    const result = await pool.query(
      'SELECT endpoint, keys FROM push_subscriptions WHERE usuario_id = $1',
      [usuarioId]
    );

    if (result.rows.length === 0) {
      console.log(`No hay suscripciones push para el usuario ${usuarioId}`);
      return { enviadas: 0, errores: 0 };
    }

    let enviadas = 0;
    let errores = 0;
    const erroresDetalle = [];

    // Enviar a todas las suscripciones del usuario
    for (const subscription of result.rows) {
      try {
        const pushSubscription = {
          endpoint: subscription.endpoint,
          keys: subscription.keys
        };

        await webpush.sendNotification(
          pushSubscription,
          JSON.stringify(payload)
        );

        enviadas++;
      } catch (error) {
        errores++;
        erroresDetalle.push(error.message);

        // Si la suscripción es inválida, eliminarla
        if (error.statusCode === 410 || error.statusCode === 404) {
          await pool.query(
            'DELETE FROM push_subscriptions WHERE endpoint = $1',
            [subscription.endpoint]
          );
          console.log(`Suscripción inválida eliminada: ${subscription.endpoint}`);
        }
      }
    }

    return { enviadas, errores, erroresDetalle };
  } catch (error) {
    console.error('Error enviando notificación push:', error);
    throw error;
  }
}

/**
 * Enviar email a un usuario
 */
async function enviarEmail(usuarioEmail, asunto, mensajeHtml) {
  if (!emailTransporter || !usuarioEmail) {
    console.log('Email transporter no configurado o email no proporcionado');
    return false;
  }

  try {
    const mailOptions = {
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: usuarioEmail,
      subject: asunto,
      html: mensajeHtml
    };

    await emailTransporter.sendMail(mailOptions);
    console.log(`Email enviado a: ${usuarioEmail}`);
    return true;
  } catch (error) {
    console.error('Error enviando email:', error);
    return false;
  }
}

/**
 * Guardar notificación en el historial
 */
async function guardarNotificacion(usuarioId, tipo, titulo, mensaje, link = null, relacionId = null) {
  try {
    await pool.query(
      `INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje, link, relacion_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [usuarioId, tipo, titulo, mensaje, link, relacionId]
    );
  } catch (error) {
    console.error('Error guardando notificación:', error);
  }
}

/**
 * Notificar cuando se crea una rendición
 */
async function notificarRendicionCreada(rendicionId, usuarioId, fechaRendicion) {
  try {
    // Obtener datos del usuario
    const usuarioResult = await pool.query(
      'SELECT nombres, apellidos, email FROM usuarios WHERE id = $1',
      [usuarioId]
    );

    if (usuarioResult.rows.length === 0) return;

    const usuario = usuarioResult.rows[0];
    const fechaFormateada = new Date(fechaRendicion).toLocaleDateString('es-PE');

    // Mensaje
    const titulo = 'Nueva Rendición Creada';
    const mensaje = `Has creado una nueva rendición del ${fechaFormateada}`;
    const payload = {
      title: titulo,
      body: mensaje,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `rendicion-${rendicionId}`,
      data: {
        url: `/rendiciones/${rendicionId}`,
        rendicionId: rendicionId
      }
    };

    // Enviar push notification
    await enviarNotificacionPush(usuarioId, payload);

    // Guardar en historial
    await guardarNotificacion(
      usuarioId,
      'rendicion_creada',
      titulo,
      mensaje,
      `/rendiciones/${rendicionId}`,
      rendicionId
    );

    // Notificar a contador y admin
    const adminsContadores = await pool.query(
      `SELECT id, nombres, apellidos, email FROM usuarios 
       WHERE rol IN ('administrador', 'contador') AND activo = true`
    );

    const tituloAdmin = 'Nueva Rendición Pendiente';
    const mensajeAdmin = `${usuario.nombres} ${usuario.apellidos} creó una nueva rendición del ${fechaFormateada}`;

    for (const admin of adminsContadores.rows) {
      const payloadAdmin = {
        title: tituloAdmin,
        body: mensajeAdmin,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `rendicion-pendiente-${rendicionId}`,
        data: {
          url: `/rendiciones/${rendicionId}`,
          rendicionId: rendicionId
        }
      };

      await enviarNotificacionPush(admin.id, payloadAdmin);
      await guardarNotificacion(
        admin.id,
        'rendicion_pendiente',
        tituloAdmin,
        mensajeAdmin,
        `/rendiciones/${rendicionId}`,
        rendicionId
      );

      // Enviar email
      if (admin.email) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const rendicionUrl = `${frontendUrl}/rendiciones/${rendicionId}`;
        const emailHtml = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Nueva Rendición Pendiente</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f7fa;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f7fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <!-- Header con gradiente -->
          <tr>
            <td style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 30px; text-align: center;">
              <div style="font-size: 48px; margin-bottom: 10px;">📋</div>
              <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600;">Nueva Rendición Pendiente</h1>
            </td>
          </tr>
          
          <!-- Contenido -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Hola <strong style="color: #2d3748;">${admin.nombres}</strong>,
              </p>
              
              <div style="background-color: #f7fafc; border-left: 4px solid #667eea; padding: 20px; margin: 25px 0; border-radius: 6px;">
                <p style="color: #2d3748; font-size: 15px; line-height: 1.6; margin: 0 0 10px 0;">
                  <span style="font-size: 20px; margin-right: 8px;">👤</span>
                  <strong>Usuario:</strong> ${usuario.nombres} ${usuario.apellidos}
                </p>
                <p style="color: #2d3748; font-size: 15px; line-height: 1.6; margin: 0;">
                  <span style="font-size: 20px; margin-right: 8px;">📅</span>
                  <strong>Fecha de Rendición:</strong> ${fechaFormateada}
                </p>
              </div>
              
              <p style="color: #4a5568; font-size: 15px; line-height: 1.6; margin: 0 0 30px 0;">
                Se ha creado una nueva rendición que requiere tu revisión y procesamiento.
              </p>
              
              <!-- Botón de acción -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0;">
                    <a href="${rendicionUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);">
                      🔍 Ver Rendición
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="color: #718096; font-size: 13px; line-height: 1.6; margin: 0 0 10px 0;">
                <strong>Sistema de Rendiciones</strong>
              </p>
              <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                Este es un correo automático, por favor no respondas.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
        `;
        await enviarEmail(admin.email, tituloAdmin, emailHtml);
      }
    }
  } catch (error) {
    console.error('Error notificando rendición creada:', error);
  }
}

/**
 * Notificar cuando se procesa una rendición
 */
async function notificarRendicionProcesada(rendicionId, usuarioId, procesadoPor) {
  try {
    // Obtener datos del usuario dueño de la rendición
    const usuarioResult = await pool.query(
      'SELECT nombres, apellidos, email FROM usuarios WHERE id = $1',
      [usuarioId]
    );

    if (usuarioResult.rows.length === 0) return;

    const usuario = usuarioResult.rows[0];

    // Obtener datos de quien procesó
    const procesadorResult = await pool.query(
      'SELECT nombres, apellidos FROM usuarios WHERE id = $1',
      [procesadoPor]
    );

    const procesador = procesadorResult.rows[0] || { nombres: 'Usuario', apellidos: '' };

    // Obtener datos de la rendición
    const rendicionResult = await pool.query(
      'SELECT fecha_rendicion FROM rendiciones WHERE id = $1',
      [rendicionId]
    );

    if (rendicionResult.rows.length === 0) return;

    const fechaFormateada = new Date(rendicionResult.rows[0].fecha_rendicion).toLocaleDateString('es-PE');

    // Mensaje para el usuario
    const titulo = 'Rendición Procesada ✅';
    const mensaje = `Tu rendición del ${fechaFormateada} ha sido procesada por ${procesador.nombres} ${procesador.apellidos}`;
    const payload = {
      title: titulo,
      body: mensaje,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: `rendicion-procesada-${rendicionId}`,
      data: {
        url: `/rendiciones/${rendicionId}`,
        rendicionId: rendicionId
      }
    };

    // Enviar push notification al usuario
    await enviarNotificacionPush(usuarioId, payload);

    // Guardar en historial
    await guardarNotificacion(
      usuarioId,
      'rendicion_procesada',
      titulo,
      mensaje,
      `/rendiciones/${rendicionId}`,
      rendicionId
    );

    // Enviar email al usuario
    if (usuario.email) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const rendicionUrl = `${frontendUrl}/rendiciones/${rendicionId}`;
      const emailHtml = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Rendición Procesada</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f7fa;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f7fa; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
          <!-- Header con gradiente verde -->
          <tr>
            <td style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 40px 30px; text-align: center;">
              <div style="font-size: 48px; margin-bottom: 10px;">✅</div>
              <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 600;">Rendición Procesada</h1>
            </td>
          </tr>
          
          <!-- Contenido -->
          <tr>
            <td style="padding: 40px 30px;">
              <p style="color: #4a5568; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Hola <strong style="color: #2d3748;">${usuario.nombres}</strong>,
              </p>
              
              <div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 20px; margin: 25px 0; border-radius: 6px;">
                <p style="color: #2d3748; font-size: 15px; line-height: 1.6; margin: 0 0 10px 0;">
                  <span style="font-size: 20px; margin-right: 8px;">🎉</span>
                  <strong>¡Excelente noticia!</strong> Tu rendición ha sido procesada exitosamente.
                </p>
                <p style="color: #2d3748; font-size: 15px; line-height: 1.6; margin: 10px 0;">
                  <span style="font-size: 20px; margin-right: 8px;">📅</span>
                  <strong>Fecha de Rendición:</strong> ${fechaFormateada}
                </p>
                <p style="color: #2d3748; font-size: 15px; line-height: 1.6; margin: 10px 0 0 0;">
                  <span style="font-size: 20px; margin-right: 8px;">👤</span>
                  <strong>Procesada por:</strong> ${procesador.nombres} ${procesador.apellidos}
                </p>
              </div>
              
              <p style="color: #4a5568; font-size: 15px; line-height: 1.6; margin: 0 0 30px 0;">
                Puedes ver los detalles de tu rendición haciendo clic en el botón de abajo.
              </p>
              
              <!-- Botón de acción -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding: 10px 0;">
                    <a href="${rendicionUrl}" style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: 600; font-size: 16px; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);">
                      📄 Ver Rendición
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f7fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
              <p style="color: #718096; font-size: 13px; line-height: 1.6; margin: 0 0 10px 0;">
                <strong>Sistema de Rendiciones</strong>
              </p>
              <p style="color: #a0aec0; font-size: 12px; margin: 0;">
                Este es un correo automático, por favor no respondas.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `;
      await enviarEmail(usuario.email, titulo, emailHtml);
    }

    // Notificar a admin que se procesó una rendición
    const admins = await pool.query(
      `SELECT id, nombres, apellidos, email FROM usuarios 
       WHERE rol = 'administrador' AND activo = true AND id != $1`,
      [procesadoPor]
    );

    const tituloAdmin = 'Rendición Procesada';
    const mensajeAdmin = `${procesador.nombres} ${procesador.apellidos} procesó la rendición del ${fechaFormateada} de ${usuario.nombres} ${usuario.apellidos}`;

    for (const admin of admins.rows) {
      const payloadAdmin = {
        title: tituloAdmin,
        body: mensajeAdmin,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: `rendicion-procesada-admin-${rendicionId}`,
        data: {
          url: `/rendiciones/${rendicionId}`,
          rendicionId: rendicionId
        }
      };

      await enviarNotificacionPush(admin.id, payloadAdmin);
      await guardarNotificacion(
        admin.id,
        'rendicion_procesada_por_contador',
        tituloAdmin,
        mensajeAdmin,
        `/rendiciones/${rendicionId}`,
        rendicionId
      );
    }
  } catch (error) {
    console.error('Error notificando rendición procesada:', error);
  }
}

module.exports = {
  enviarNotificacionPush,
  enviarEmail,
  guardarNotificacion,
  notificarRendicionCreada,
  notificarRendicionProcesada,
  vapidPublicKey
};

