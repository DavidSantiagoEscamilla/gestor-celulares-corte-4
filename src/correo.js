import nodemailer from 'nodemailer';
export function crearCorreo(env = process.env, peticion = fetch) {
  if (env.MAIL_PROVIDER === 'emailjs') {
    const { EMAILJS_SERVICE_ID:service_id, EMAILJS_TEMPLATE_ID:template_id,
      EMAILJS_PUBLIC_KEY:user_id, EMAILJS_PRIVATE_KEY:accessToken } = env;
    if (![service_id, template_id, user_id, accessToken].every(v => typeof v === 'string' && v.trim())) {
      throw Error('Faltan las credenciales del proveedor de correo.');
    }
    return async (correo, url) => {
      const respuesta = await peticion('https://api.emailjs.com/api/v1.0/email/send', {
        method:'POST', headers:{'Content-Type':'application/json'},
        redirect:'error', signal:AbortSignal.timeout(10000),
        body:JSON.stringify({service_id, template_id, user_id, accessToken, template_params:{to_email:correo, reset_url:url}})
      });
      if (!respuesta.ok) throw Object.assign(Error('El proveedor rechazó el envío de recuperación.'), {code:'EMAILJS_'+respuesta.status});
    };
  }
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
