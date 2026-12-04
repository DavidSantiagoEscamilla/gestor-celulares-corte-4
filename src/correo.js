import nodemailer from 'nodemailer';
export function crearCorreo(env = process.env) {
  if (!env.SMTP_HOST || !env.MAIL_FROM) return null;
  const puerto = Number(env.SMTP_PORT || 587);
  const transporte = nodemailer.createTransport({
    host:env.SMTP_HOST, port:puerto, secure:puerto === 465,
    requireTLS: env.SMTP_REQUIRE_TLS !== 'false' && puerto !== 465,
    ...(env.SMTP_USER ? {auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}} : {}),
    connectionTimeout:5000, greetingTimeout:5000, socketTimeout:8000
  });
  return async (correo, url) => transporte.sendMail({
    from:env.MAIL_FROM, to:correo, subject:'Restablece tu contraseña · Gestor de Celulares',
    text:'Solicitaste cambiar tu contraseña. Abre este enlace de un solo uso; vence en 30 minutos:\n\n' + url +
      '\n\nSi tú no lo solicitaste, ignora este correo. Nunca enviamos tu contraseña.'
  });
}
