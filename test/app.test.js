import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { SMTPServer } from 'smtp-server';
import { abrirBD } from '../src/db.js';
import { construirApp } from '../src/app.js';
import { crearCorreo } from '../src/correo.js';

test('Ejercicio 11: autenticación, 2 CRUD, 4 reportes y recuperación por SMTP',async t=>{
  const recibidos=[];
  const smtp=new SMTPServer({disabledCommands:['AUTH','STARTTLS'],onData(stream,sesion,fin){
    let body='';
    stream.on('data',chunk=>body+=chunk);
    stream.on('end',()=>{recibidos.push({raw:body,para:sesion.envelope.rcptTo[0].address});fin();});
  }});
  smtp.listen(0,'127.0.0.1');await once(smtp.server,'listening');
  t.after(()=>new Promise(resolve=>smtp.close(resolve)));
  const db=await abrirBD({PGLITE_DIR:'memory://'});
  t.after(()=>db.close());
  const env={APP_URL:'http://localhost:3000',ADMIN_USERNAME:'tutor',ADMIN_EMAIL:'tutor@example.test',ADMIN_NOMBRE:'Tutor Demo',ADMIN_PASSWORD:'ClaseTutor-2026-demo',
    SMTP_HOST:'127.0.0.1',SMTP_PORT:String(smtp.server.address().port),SMTP_REQUIRE_TLS:'false',MAIL_FROM:'clase@example.test'};
  const app=await construirApp({db,env,enviar:crearCorreo(env)});
  const server=app.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const host='http://127.0.0.1:'+server.address().port;
  function cliente(){
    let sess='';
    return async(path,status,method='GET',body={},origin)=>{
      const r=await fetch(host+path,{method,headers:{...(sess?{cookie:sess}:{}),...(origin?{origin}:{}),
        ...(method==='GET'?{}:{'content-type':'application/json'})},...(method==='GET'?{}:{body:JSON.stringify(body)})});
      const cookie=r.headers.get('set-cookie');
      if(cookie)sess=cookie.split(';')[0];
      const result=await r.json();
      assert.equal(r.status,status,method+' '+path+': '+JSON.stringify(result));
      return result;
    };
  }
  const admin=cliente(), ana=cliente(), desconocido=cliente();
  const mk=(username,nombre,email)=>({username,nombre,email,password:'ClaveTemporal-2026'});
  const login=(cliente,identificador,password,status=200)=>cliente('/api/login',status,'POST',{identificador,password});
  await t.test('login, mantenimiento de usuarios y permisos',async()=>{
    assert.equal((await admin('/health',200)).bd,'PostgreSQL');
    await admin('/api/celulares',401);
    await admin('/api/login',403,'POST',{identificador:'tutor',password:env.ADMIN_PASSWORD},'https://other.example');
    await login(admin,'tutor','contraseña equivocada',401);
    assert.equal((await login(admin,'tutor',env.ADMIN_PASSWORD)).rol,'admin');
    const a=await admin('/api/usuarios',201,'POST',mk('ana','Ana Pérez','ana@uni.edu.co'));
    assert.equal(a.password,undefined);
    await admin('/api/usuarios',409,'POST',mk('ana','Otra Ana','ana2@uni.edu.co'));
    const b=await admin('/api/usuarios',201,'POST',mk('beto','Beto','beto@ejemplo.co'));
    await admin('/api/usuarios/'+a.id,200,'PUT',{username:'ana',nombre:'Ana María Pérez',email:'ana@uni.edu.co'});
    await admin('/api/usuarios/'+b.id,200,'DELETE');
    const almacenado=(await db.query('SELECT password FROM usuarios WHERE id=$1',[a.id])).rows[0].password;
    assert.notEqual(almacenado,'ClaveTemporal-2026');
    assert.deepEqual((await admin('/api/usuarios',200)).map(r=>r.username),['tutor','ana']);
    assert.equal((await login(ana,'ana@uni.edu.co','ClaveTemporal-2026')).rol,'usuario');
    await ana('/api/usuarios',403);
  });
  await t.test('inventario personalizado y los cuatro reportes',async()=>{
    const a=await ana('/api/celulares',201,'POST',{marca:'Samsung',modelo:'A55',almacenamiento:128,precio:1250000});
    await ana('/api/celulares/'+a.id,200,'PUT',{marca:'Samsung',modelo:'A55',almacenamiento:256,precio:1300000});
    const temporal=await ana('/api/celulares',201,'POST',{marca:'Motorola',modelo:'G54',almacenamiento:128,precio:650000});
    assert.equal((await ana('/api/celulares',200)).length,2);
    assert.equal((await admin('/api/celulares',200)).length,0);
    await admin('/api/celulares/'+a.id,404,'DELETE');
    assert.equal((await ana('/api/reportes/celulares/marca?marca=samsung',200)).filas[0].almacenamiento,256);
    assert.equal((await ana('/api/reportes/celulares/precio?min=500000&max=800000',200)).filas[0].modelo,'G54');
    await ana('/api/reportes/celulares/precio?min=800000&max=500000',400);
    assert.equal((await admin('/api/reportes/usuarios/nombre?nombre=Mar%C3%ADa',200)).filas[0].username,'ana');
    assert.equal((await admin('/api/reportes/usuarios/dominio?dominio=uni.edu.co',200)).total,1);
    await ana('/api/reportes/usuarios/nombre?nombre=Ana',403);
    await ana('/api/celulares/'+temporal.id,200,'DELETE');
    assert.equal((await ana('/api/celulares',200)).length,1);
  });
  await t.test('correo SMTP recibido y enlace de un solo uso',async()=>{
    const no=await desconocido('/api/recuperar',202,'POST',{email:'ausente@uni.edu.co'});
    const si=await desconocido('/api/recuperar',202,'POST',{email:'ana@uni.edu.co'});
    assert.deepEqual(no,si);
    for(let i=0;i<50&&!recibidos.length;i++)await new Promise(r=>setTimeout(r,50));
    assert.equal(recibidos.length,1);
    assert.equal(recibidos[0].para,'ana@uni.edu.co');
    const link=recibidos[0].raw.replace(/=\r?\n/g,'').replace(/=3D/g,'=');
    const token=link.match(/#restablecer=([a-f0-9]{64})/)?.[1];
    assert.ok(token,'el correo debe contener un enlace válido');
    assert.ok(!link.includes('ClaveTemporal-2026'));
    await desconocido('/api/restablecer',200,'POST',{token,password:'ClaveNueva-2026!'});
    await desconocido('/api/restablecer',400,'POST',{token,password:'ClaveNueva-2026!'});
    await ana('/api/sesion',401);
    await login(ana,'ana','ClaveTemporal-2026',401);
    await login(ana,'ana','ClaveNueva-2026!');
    await ana('/api/salir',200,'POST');
    await ana('/api/sesion',401);
  });
});
