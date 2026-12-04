export function error(status, mensaje) {
  return Object.assign(new Error(mensaje), {status});
}
export function texto(valor, campo, max, min = 1) {
  if (typeof valor !== 'string' || valor.trim().length < min || valor.trim().length > max)
    throw error(400, campo + ': ingresa entre ' + min + ' y ' + max + ' caracteres.');
  return valor.trim();
}
export function correo(valor) {
  const email = texto(valor, 'Correo', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw error(400,'Correo inválido.');
  return email;
}
export function clave(valor, min = 10) {
  if (typeof valor !== 'string' || valor.length < min || valor.length > 128)
    throw error(400,'La contraseña debe tener entre ' + min + ' y 128 caracteres.');
  return valor;
}
export function entero(valor, campo, min, max) {
  if ((typeof valor !== 'number' && (typeof valor !== 'string' || !/^\d+$/.test(valor))) ||
      !Number.isSafeInteger(Number(valor)) || Number(valor) < min || Number(valor) > max)
    throw error(400, campo + ': ingresa un número entero entre ' + min + ' y ' + max + '.');
  return Number(valor);
}
export function usuario(datos, nuevo) {
  const username = texto(datos.username,'Usuario',40,3).toLowerCase();
  if (!/^[a-z0-9_.-]+$/.test(username)) throw error(400,'El usuario solo admite letras, números, puntos, guion y guion bajo.');
  return { username, nombre:texto(datos.nombre,'Nombre',100), email:correo(datos.email),
    password: nuevo || datos.password ? clave(datos.password) : null };
}
export function celular(d) {
  return { marca:texto(d.marca,'Marca',60), modelo:texto(d.modelo,'Modelo',100),
    almacenamiento:entero(d.almacenamiento,'Almacenamiento',1,32768), precio:entero(d.precio,'Precio',0,1000000000) };
}
