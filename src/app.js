import { ficha } from '../public/ficha.js';
import express from 'express';
import { fileURLToPath } from 'node:url';
import { token, hashToken, tokenValido, protegerClave, verificaClave, limitar } from './seguridad.js';
import { error, texto, correo, clave, entero, usuario, celular, decimal } from './validacion.js';

const camposUsuario = 'id, username, nombre, email, rol';
const columnasEquipo = ['marca','modelo','almacenamiento','precio', ...ficha.map(([k])=>k)];
const camposEquipo = ['id',...columnasEquipo].join(', ');
const confirmacion = 'Si el correo está registrado, recibirás un enlace de recuperación.';
const sesionHoras = 12;
const id = valor => entero(valor,'ID',1,2147483647);

export async function construirApp({db, enviar = null, env = {}}) {
  const app = express();
  const origen = new URL(env.APP_URL || 'http://localhost:3000');
  if (!['http:', 'https:'].includes(origen.protocol) || origen.username || origen.password || origen.pathname !== '/' || origen.search || origen.hash)
    throw new Error('APP_URL debe contener el origen sin ruta.');
  const mobileOrigin = env.MOBILE_ORIGIN || '';
  if (mobileOrigin && !['https://app.gestorcelulares.local','http://app.gestorcelulares.local'].includes(mobileOrigin))
    throw new Error('MOBILE_ORIGIN no coincide con el origen oficial de la app Cordova.');
  if (mobileOrigin.startsWith('http:') && origen.protocol === 'https:')
    throw new Error('Una API pública HTTPS requiere un cliente móvil con origen HTTPS.');
  app.disable('x-powered-by');
  if (env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.use((_req,res,next) => {
    res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      'Permissions-Policy':'camera=(), microphone=(), geolocation=()'});
    next();
  });
  app.use('/api',(req,res,next)=>{
    res.set('Cache-Control','no-store');
    res.vary('Origin');
    const requestOrigin = req.get('origin') || '';
    const esOrigenMovil = Boolean(mobileOrigin && requestOrigin === mobileOrigin);
    req.clienteMovil = esOrigenMovil && req.get('X-Gestor-Cliente') === 'cordova';
    if(esOrigenMovil) {
      res.set('Access-Control-Allow-Origin', mobileOrigin);
      if(req.method==='OPTIONS') {
        res.set('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');
        res.set('Access-Control-Allow-Headers','Content-Type, Authorization, X-Gestor-Cliente');
        return res.sendStatus(204);
      }
      if(!req.clienteMovil) return next(error(403,'Cliente móvil inválido.'));
    }
    if (['POST','PUT','DELETE'].includes(req.method)) {
      if (requestOrigin && requestOrigin !== origen.origin && !req.clienteMovil) return next(error(403,'Origen no permitido.'));
      if (!req.is('application/json')) return next(error(415,'Envía datos JSON.'));
    }
    next();
  },express.json({limit:'12kb'}));
  const cookieConfig = { httpOnly:true, sameSite:'strict', secure:origen.protocol==='https:', path:'/' };
  const cookie = req => req.headers.cookie?.split(/;\s*/).find(c => c.startsWith('gestor4='))?.slice(8);
  const actual = async (req,_res,next) => {
    const t = req.clienteMovil ? req.get('authorization')?.match(/^Bearer ([a-f0-9]{64})$/)?.[1] : cookie(req);
    if (!tokenValido(t)) throw error(401,'Inicia sesión.');
    const {rows:[u]} = await db.query(
      'SELECT u.id,u.username,u.nombre,u.email,u.rol FROM usuarios u JOIN sesiones s ON s.usuario_id=u.id WHERE s.token_hash=$1 AND s.vence > NOW()', [hashToken(t)]);
    if (!u) throw error(401,'Inicia sesión.');
    req.usuario = u;
    req.sesion = hashToken(t);
    next();
  };
  const admin = (req,_res,next) => {
    if (req.usuario.rol !== 'admin') throw error(403,'Se necesita una cuenta administradora.');
    next();
  };
  const loginLimite = limitar({max:25,ventana:10*60_000,clave:req=>req.ip});
  const recuperarLimite = limitar({max:10,ventana:15*60_000,clave:req=>req.ip});
  const recuperarCuenta = limitar({max:4,ventana:30*60_000,
    clave:req=>String(req.body?.email || '').slice(0,254).trim().toLowerCase()});
  if (env.ADMIN_PASSWORD) {
    const u = usuario({username:env.ADMIN_USERNAME || 'admin',nombre:env.ADMIN_NOMBRE || 'Administración',email:env.ADMIN_EMAIL,password:env.ADMIN_PASSWORD},true);
    const {rows:[adminActual]} = await db.query("SELECT id FROM usuarios WHERE rol='admin' LIMIT 1");
    if (!adminActual) await db.query(
      "INSERT INTO usuarios(username,password,nombre,email,rol) VALUES($1,$2,$3,$4,'admin')",
      [u.username,await protegerClave(u.password),u.nombre,u.email]);
  }

  app.get('/health', async (_req,res) => {
    await db.query('SELECT 1');
    res.json({ estado:'ok', bd:'PostgreSQL' });
  });
  app.post('/api/login', loginLimite, async (req,res) => {
    const identificador = texto(req.body.identificador,'Usuario o correo',254).toLowerCase();
    const password = clave(req.body.password,1);
    const {rows:[u]} = await db.query('SELECT '+camposUsuario+', password FROM usuarios WHERE username=$1 OR email=$1 LIMIT 1',[identificador]);
    if (!(await verificaClave(password,u?.password))) throw error(401,'Usuario o contraseña incorrectos.');
    const sesion = token();
    await db.query('DELETE FROM sesiones WHERE vence <= NOW()');
    await db.query("INSERT INTO sesiones(token_hash,usuario_id,vence) VALUES($1,$2,NOW()+INTERVAL '12 hours')",[hashToken(sesion),u.id]);
    const {password: _privado, ...publico} = u;
    if(req.clienteMovil) return res.json({...publico, token:sesion});
    res.cookie('gestor4',sesion,{...cookieConfig,maxAge:sesionHoras*3600_000}).json(publico);
  });
  app.get('/api/sesion', actual, (req,res) => res.json(req.usuario));
  app.post('/api/salir',actual,async (req,res)=>{
    await db.query('DELETE FROM sesiones WHERE token_hash=$1',[req.sesion]);
    res.clearCookie('gestor4',cookieConfig).json({ok:true});
  });
  app.post('/api/recuperar',recuperarLimite,recuperarCuenta,async(req,res)=>{
    const email = correo(req.body.email);
    if (!enviar) throw error(503,'Correo no configurado. Verifica la configuración SMTP.');
    const {rows:[u]} = await db.query('SELECT id FROM usuarios WHERE email=$1',[email]);
    if (!u) return res.status(202).json({mensaje:confirmacion});
    const t = token();
    const huella = hashToken(t);
    await db.query("INSERT INTO restablecimientos(token_hash,usuario_id,vence) VALUES($1,$2,NOW()+INTERVAL '30 minutes') ON CONFLICT(usuario_id) DO UPDATE SET token_hash=EXCLUDED.token_hash, vence=EXCLUDED.vence",[huella,u.id]);
    const link = new URL('/',origen);
    link.hash = 'restablecer=' + t;
    // Respuesta igual para cuentas existentes y no existentes; el proceso SMTP no revela la existencia de una cuenta.
    void Promise.resolve().then(()=>enviar(email,link.href)).then(()=>console.info('SMTP aceptó el correo de recuperación.')).catch(async e => {
      console.error('No se pudo entregar el correo de recuperación:',e.code || 'SMTP', String(e.response || '').replace(/[^\s<>@]+@[^\s<>]+/g, '[correo]').replace(/re_[A-Za-z0-9_]+/g,'[clave]').slice(0,350));
      await db.query('DELETE FROM restablecimientos WHERE token_hash=$1',[huella]).catch(()=>{});
    });
    res.status(202).json({mensaje:confirmacion});
  });
  app.post('/api/restablecer',recuperarLimite,async(req,res)=>{
    if (!tokenValido(req.body.token)) throw error(400,'Enlace inválido o vencido.');
    const protegida = await protegerClave(clave(req.body.password));
    await db.transaction(async tx=>{
      const {rows:[fila]} = await tx.query('DELETE FROM restablecimientos WHERE token_hash=$1 AND vence > NOW() RETURNING usuario_id',[hashToken(req.body.token)]);
      if (!fila) throw error(400,'Enlace inválido o vencido.');
      await tx.query('UPDATE usuarios SET password=$1 WHERE id=$2',[protegida,fila.usuario_id]);
      await tx.query('DELETE FROM sesiones WHERE usuario_id=$1',[fila.usuario_id]);
    });
    res.clearCookie('gestor4',cookieConfig).json({mensaje:'Contraseña actualizada. Inicia sesión.'});
  });

  app.get('/api/usuarios',actual,admin,async(_req,res)=>{
    res.json((await db.query('SELECT '+camposUsuario+' FROM usuarios ORDER BY id')).rows);
  });
  app.post('/api/usuarios',actual,admin,async(req,res)=>{
    const u = usuario(req.body,true);
    const {rows:[nuevo]} = await db.query('INSERT INTO usuarios(username,password,nombre,email) VALUES($1,$2,$3,$4) RETURNING '+camposUsuario,
      [u.username,await protegerClave(u.password),u.nombre,u.email]);
    res.status(201).json(nuevo);
  });
  app.put('/api/usuarios/:id',actual,admin,async(req,res)=>{
    const u = usuario(req.body,false), uid = id(req.params.id);
    const nueva = u.password ? await protegerClave(u.password) : null;
    const fila = await db.transaction(async tx=>{
      const {rows:[previo]} = await tx.query('SELECT email FROM usuarios WHERE id=$1 FOR UPDATE',[uid]);
      if (!previo) throw error(404,'Usuario no encontrado.');
      const {rows:[f]} = await tx.query('UPDATE usuarios SET username=$1,nombre=$2,email=$3,password=COALESCE($4,password) WHERE id=$5 RETURNING '+camposUsuario,
        [u.username,u.nombre,u.email,nueva,uid]);
      if (nueva || previo.email!==u.email) {
        await tx.query('DELETE FROM restablecimientos WHERE usuario_id=$1',[uid]);
        await tx.query('DELETE FROM sesiones WHERE usuario_id=$1 AND token_hash <> $2',[uid,req.sesion]);
      }
      return f;
    });
    res.json(fila);
  });
  app.delete('/api/usuarios/:id',actual,admin,async(req,res)=>{
    const uid = id(req.params.id);
    const {rows:[f]} = await db.query("DELETE FROM usuarios WHERE id=$1 AND rol='usuario' RETURNING id",[uid]);
    if (!f) throw error(404,'No se encontró una cuenta eliminable.');
    res.json({ok:true});
  });
  app.get('/api/celulares',actual,async(req,res)=>{
    res.json((await db.query('SELECT '+camposEquipo+' FROM celulares WHERE usuario_id=$1 ORDER BY id',[req.usuario.id])).rows);
  });
  app.post('/api/celulares',actual,async(req,res)=>{
    const c = celular(req.body);
    const placeholders=columnasEquipo.map((_, i)=>'$'+(i+2)).join(',');
    const {rows:[f]} = await db.query('INSERT INTO celulares(usuario_id,'+columnasEquipo.join(',')+') VALUES($1,'+placeholders+') RETURNING '+camposEquipo,
      [req.usuario.id,...columnasEquipo.map(k=>c[k])]);
    res.status(201).json(f);
  });
  app.put('/api/celulares/:id',actual,async(req,res)=>{
    const c = celular(req.body);
    const asignaciones=columnasEquipo.map((k,i)=>k+'=$'+(i+1)).join(',');
    const n=columnasEquipo.length;
    const {rows:[f]} = await db.query('UPDATE celulares SET '+asignaciones+' WHERE id=$'+(n+1)+' AND usuario_id=$'+(n+2)+' RETURNING '+camposEquipo,
      [...columnasEquipo.map(k=>c[k]),id(req.params.id),req.usuario.id]);
    if (!f) throw error(404,'Celular no encontrado.');
    res.json(f);
  });
  app.delete('/api/celulares/:id',actual,async(req,res)=>{
    const {rows:[f]} = await db.query('DELETE FROM celulares WHERE id=$1 AND usuario_id=$2 RETURNING id',[id(req.params.id),req.usuario.id]);
    if (!f) throw error(404,'Celular no encontrado.');
    res.json({ok:true});
  });

  app.get('/api/reportes/usuarios/nombre',actual,admin,async(req,res)=>{
    const q = texto(req.query.nombre,'Nombre',100);
    const {rows} = await db.query('SELECT '+camposUsuario+' FROM usuarios WHERE STRPOS(LOWER(nombre),LOWER($1)) > 0 ORDER BY nombre,id',[q]);
    res.json({total:rows.length,filas:rows});
  });
  app.get('/api/reportes/usuarios/dominio',actual,admin,async(req,res)=>{
    const q = texto(req.query.dominio,'Dominio',253).replace(/^@/,'').toLowerCase();
    if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(q)) throw error(400,'Ingresa un dominio, por ejemplo correo.edu.co.');
    const {rows} = await db.query("SELECT "+camposUsuario+" FROM usuarios WHERE SPLIT_PART(email,'@',2)=$1 ORDER BY email",[q]);
    res.json({total:rows.length,filas:rows});
  });
  app.get('/api/reportes/celulares/marca',actual,async(req,res)=>{
    const q = texto(req.query.marca,'Marca',60);
    const {rows} = await db.query('SELECT '+camposEquipo+' FROM celulares WHERE usuario_id=$1 AND LOWER(marca)=LOWER($2) ORDER BY modelo,id',[req.usuario.id,q]);
    res.json({total:rows.length,filas:rows});
  });
  app.get('/api/reportes/celulares/precio',actual,async(req,res)=>{
    const min = entero(req.query.min,'Precio mínimo',0,1000000000);
    const max = entero(req.query.max,'Precio máximo',min,1000000000);
    const {rows} = await db.query('SELECT '+camposEquipo+' FROM celulares WHERE usuario_id=$1 AND precio BETWEEN $2 AND $3 ORDER BY precio,id',[req.usuario.id,min,max]);
    res.json({total:rows.length,filas:rows});
  });

  app.get('/api/reportes/celulares/ram',actual,async(req,res)=>{
    const min=decimal(req.query.min,'RAM mínima',0.25,128);
    const max=decimal(req.query.max,'RAM máxima',min,128);
    const {rows}=await db.query('SELECT '+camposEquipo+' FROM celulares WHERE usuario_id=$1 AND ram BETWEEN $2 AND $3 ORDER BY ram,id',[req.usuario.id,min,max]);
    res.json({total:rows.length,filas:rows});
  });

  app.use('/api',(_req,res)=>res.status(404).json({error:'Ruta no encontrada.'}));
  app.use(express.static(fileURLToPath(new URL('../public',import.meta.url))));
  app.use((e,_req,res,_next)=>{
    if (e.code === '23505' && e.constraint === 'celulares_imei_usuario_idx') return res.status(409).json({error:'Este IMEI ya está en tu inventario.'});
    if (e.code === '23505') return res.status(409).json({error:'Ese usuario o correo ya existe.'});
    const status = e.status >= 400 && e.status < 600 ? e.status : 500;
    if (status===500) console.error('Error de aplicación:',e.code || e.name);
    res.status(status).json({error:status===500?'Error en el servidor.':e.type==='entity.parse.failed'?'JSON inválido.':e.message});
  });
  return app;
}
