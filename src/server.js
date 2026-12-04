import { abrirBD } from './db.js';
import { crearCorreo } from './correo.js';
import { construirApp } from './app.js';
const port = Number(process.env.PORT || 3000);
const db = await abrirBD();
const app = await construirApp({db, enviar:crearCorreo(), env:process.env});
const servidor = app.listen(port, process.env.BIND_HOST || '0.0.0.0', () => {
  console.log('Gestor de Celulares en el puerto ' + port);
});
const salir = () => servidor.close(async () => { await db.close(); process.exit(0); });
process.on('SIGTERM', salir);
process.on('SIGINT', salir);
