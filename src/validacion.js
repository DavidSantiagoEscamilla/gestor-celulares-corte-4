import { ficha } from '../public/ficha.js';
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
function booleano(v, campo) {
  if (v === true || v === 'true') return true;
  if (v === false || v === 'false') return false;
  throw error(400, campo + ': elige Sí o No.');
}
export function decimal(v, campo, min, max) {
  const n = typeof v === 'string' ? v.trim().replace(',', '.') : v;
  if ((typeof n !== 'string' && typeof n !== 'number') || !/^\d+(\.\d{1,2})?$/.test(String(n)) ||
      Number(n) < min || Number(n) > max) throw error(400, campo + ': escribe un valor entre ' + min + ' y ' + max + '.');
  return Number(n);
}
export function celular(d) {
  const data={ marca:texto(d.marca,'Marca',60), modelo:d.modelo?texto(d.modelo,'Modelo',100):'',
    almacenamiento:entero(d.almacenamiento,'Almacenamiento principal',1,32768), precio:d.precio==null||d.precio===''?0:entero(d.precio,'Precio',0,1000000000) };
  for(const [k,l,t,min,max] of ficha) {
    if(t==='identificador') {
      const raw=texto(d[k],l,15,15);
      if(!/^\d{15}$/.test(raw))throw error(400,'El IMEI debe contener 15 dígitos.');
      data[k]=raw;
    } else if(t==='texto') data[k]=texto(d[k],l,100);
    else if(t==='decimal') data[k]=decimal(d[k],l,min,max);
    else if(t==='numero') data[k]=entero(d[k],l,min,max);
    else data[k]=booleano(d[k],l);
  }
  return data;
}
