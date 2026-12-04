import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb);
export const token = () => randomBytes(32).toString('hex');
export const hashToken = valor => createHash('sha256').update(valor).digest('hex');
export const tokenValido = valor => typeof valor === 'string' && /^[a-f0-9]{64}$/.test(valor);
const scryptOpciones = {N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024};

export async function protegerClave(clave, sal = randomBytes(16).toString('hex')) {
  const hash = await scrypt(clave, sal, 64, scryptOpciones);
  return sal + ':' + hash.toString('hex');
}
export async function verificaClave(clave, registro) {
  const sal = registro?.split(':')[0] || '23c8c0d176ef171913db580a938220c5';
  const calculada = await protegerClave(clave, sal);
  const guardada = registro || sal + ':' + '0'.repeat(128);
  return guardada.length === calculada.length && timingSafeEqual(Buffer.from(guardada), Buffer.from(calculada)) && Boolean(registro);
}

export function limitar({ max, ventana, clave }) {
  const registros = new Map();
  return (req, res, next) => {
    const ahora = Date.now();
    for (const [k, dato] of registros) if (dato.hasta <= ahora) registros.delete(k);
    const k = clave(req);
    const dato = registros.get(k) || {cantidad:0,hasta:ahora+ventana};
    if (dato.cantidad >= max || (!registros.has(k) && registros.size >= 10000)) {
      res.set('Retry-After', String(Math.max(1, Math.ceil((dato.hasta-ahora)/1000))));
      return res.status(429).json({ error:'Demasiados intentos. Intenta más tarde.' });
    }
    dato.cantidad++;
    registros.set(k, dato);
    next();
  };
}
