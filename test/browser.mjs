import { ficha } from '../public/ficha.js';
import { fichaDemo } from './ficha-demo.js';
import { chromium } from 'playwright-core';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { abrirBD } from '../src/db.js';
import { construirApp } from '../src/app.js';

const db=await abrirBD({PGLITE_DIR:'memory://'});
const app=await construirApp({db,env:{APP_URL:'http://localhost:43782',ADMIN_EMAIL:'demo@example.test',ADMIN_PASSWORD:'Demostracion-2026!'}});
const servidor=app.listen(43782);await once(servidor,'listening');
let navegador;
try {
  navegador=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:process.env.CHROMIUM_NO_SANDBOX==='1'?['--no-sandbox']:[]});
  const pagina=await navegador.newPage({viewport:{width:390,height:844}});
  const errores=[];pagina.on('pageerror',e=>errores.push(e.message));
  await pagina.goto('http://localhost:43782');
  await pagina.getByLabel('Usuario o correo').fill('admin');
  await pagina.getByLabel('Contraseña',{exact:true}).fill('Demostracion-2026!');
  await pagina.getByRole('button',{name:'Entrar',exact:true}).click();
  await pagina.getByRole('heading',{name:'Agregar celular'}).waitFor();
  await pagina.getByLabel('Marca',{exact:true}).fill('Samsung');
  await pagina.getByLabel('Modelo (opcional)',{exact:true}).fill('Galaxy A55');
  await pagina.getByLabel('Almacenamiento principal (GB)').fill('128');
  await pagina.getByLabel('Precio (COP, opcional)').fill('1300000');
  for(const [k,label,t] of ficha){
    const input=pagina.getByLabel(label,{exact:true});
    if(t==='booleano')await input.selectOption(String(fichaDemo[k]));
    else await input.fill(String(fichaDemo[k]));
  }
  await pagina.getByRole('button',{name:'Guardar celular'}).click();
  await pagina.getByRole('cell',{name:'Galaxy A55'}).waitFor();
  await pagina.getByRole('button',{name:'Ficha',exact:true}).click();
  await pagina.getByText(fichaDemo.imei,{exact:true}).waitFor();
  await pagina.getByRole('button',{name:'Usuarios',exact:true}).click();
  await pagina.getByLabel('Nombre completo').fill('Ana Pérez');
  await pagina.getByLabel('Nombre de usuario').fill('ana');
  await pagina.getByLabel('Correo electrónico').fill('ana@uni.edu.co');
  await pagina.getByLabel('Contraseña inicial').fill('Demostracion-Ana-2026!');
  await pagina.getByRole('button',{name:'Crear usuario',exact:true}).click();
  await pagina.getByRole('cell',{name:'Ana Pérez',exact:true}).waitFor();
  await pagina.getByRole('button',{name:'Reportes',exact:true}).click();
  await pagina.getByLabel('Tipo de reporte').selectOption({label:'Usuarios por dominio de correo'});
  await pagina.getByLabel('Dominio (sin @)').fill('uni.edu.co');
  await pagina.getByRole('button',{name:'Generar reporte'}).click();
  await pagina.getByRole('cell',{name:'Ana Pérez',exact:true}).waitFor();
  await pagina.getByText('Registros encontrados: 1').waitFor();
  assert.equal(await pagina.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errores,[]);
  if(process.env.C4_SCREENSHOT)await pagina.screenshot({path:process.env.C4_SCREENSHOT});
  console.log('Chrome: login, alta de celular y usuario, reporte parametrizado y vista móvil verificados.');
} finally {
  if(navegador)await navegador.close();
  await new Promise(resolve=>servidor.close(resolve));
  await db.close();
}
