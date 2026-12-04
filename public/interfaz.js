import { ficha } from './ficha.js';
const vista = document.querySelector('#vista');
const nav = document.querySelector('#navegacion');
const sesion = document.querySelector('#sesion');
const aviso = document.querySelector('#aviso');
const moneda = new Intl.NumberFormat('es-CO',{ style:'currency',currency:'COP',maximumFractionDigits:0 });
let cuenta = null;
const apiMovil = globalThis.GESTOR_CORDOVA_API || '';
let tokenMovil = '';

function el(tag, atributos={}, ...contenido) {
  const n = document.createElement(tag);
  for(const [k,v] of Object.entries(atributos)) if(v!==undefined) n.setAttribute(k,String(v));
  for (const c of contenido.flat()) if (c!==undefined&&c!==null) n.append(c instanceof Node ? c : String(c));
  return n;
}
function boton(texto,fn,clase='secundario') {
  const n=el('button',{type:'button',class:clase},texto);
  n.addEventListener('click',()=>void operar(fn));
  return n;
}
function mostrar(texto='',error=false) { aviso.textContent=texto; aviso.hidden=!texto; aviso.className=error?'error':''; }
async function operar(fn) { try { await fn(); } catch(e){ mostrar(e.message,true); } }

async function api(ruta, metodo='GET', datos={}) {
  let r;
  try {
    const headers = {};
    if (metodo !== 'GET') headers['Content-Type']='application/json';
    if (apiMovil) {
      headers['X-Gestor-Cliente']='cordova';
      if(tokenMovil) headers.Authorization='Bearer '+tokenMovil;
    }
    r=await fetch(apiMovil+'/api'+ruta,{method:metodo,headers,credentials:apiMovil?'omit':'same-origin',redirect:'error',
      ...(metodo==='GET'?{}:{body:JSON.stringify(datos)})});
  } catch { throw Error('No pude conectarme al servidor. Intenta de nuevo.'); }
  const json=await r.json();
  if (!r.ok) {
    if(apiMovil && r.status===401 && tokenMovil && ruta!=='/login') {
      tokenMovil='';cuenta=null;menu();login();
    }
    throw Object.assign(Error(json.error||'No se pudo completar la operación.'),{status:r.status});
  }
  if(apiMovil && ruta==='/login'){tokenMovil=json.token;delete json.token;}
  if(apiMovil && ruta==='/salir')tokenMovil='';
  return json;
}
function campo(x) {
  if (x.tipo==='booleano') {
    const lista=el('select',{name:x.nombre,required:'required','aria-label':x.etiqueta},el('option',{value:''},'Elige una opción'),el('option',{value:'true'},'Sí'),el('option',{value:'false'},'No'));
    if(x.valor!==undefined&&x.valor!==null) lista.value=String(x.valor);
    return el('label',{},x.etiqueta,lista);
  }
  return el('label',{},x.etiqueta,el('input',{name:x.nombre,type:x.tipo||'text',value:x.valor??'',required:x.opcional?undefined:'required',
    autocomplete:x.auto||'off',minlength:x.minL,maxlength:x.maxL,min:x.min,max:x.max,step:x.tipo==='number'?(x.step||1):undefined,inputmode:x.inputmode,pattern:x.pattern,
    placeholder:x.placeholder}));
}
function form(campos,texto,guardar,clases='') {
  const botonEnviar=el('button',{type:'submit'},texto);
  const f=el('form',{class:'formulario '+clases},campos.map(campo), el('div',{class:'botones'},botonEnviar));
  f.addEventListener('submit',e=>{
    e.preventDefault();
    if (botonEnviar.disabled) return;
    botonEnviar.disabled=true;
    mostrar();
    void operar(async()=>{
      try { await guardar(Object.fromEntries(new FormData(f))); }
      finally { botonEnviar.disabled=false; }
    });
  });
  return f;
}
function limpiar(titulo,descripcion='',inicio=false) {
  vista.className=inicio?'tarjeta inicio':'tarjeta';
  vista.replaceChildren(el('h2',{},titulo));
  if (descripcion) vista.append(el('p',{class:'muted'},descripcion));
}
function tabla(filas,cols,acciones) {
  if(!filas.length)return el('p',{class:'muted'},'No se encontraron registros.');
  const colsTxt=cols.map(([titulo])=>el('th',{scope:'col'},titulo));
  if(acciones) colsTxt.push(el('th',{scope:'col'},'Acciones'));
  const body=filas.map(f=>{
    const cells=cols.map(([,campo])=>el('td',{},typeof campo==='function'?campo(f):f[campo]));
    if(acciones)cells.push(el('td',{},el('div',{class:'botones'},acciones(f))));
    return el('tr',{},cells);
  });
  return el('div',{class:'tabla'},el('table',{},el('thead',{},el('tr',{},colsTxt)),el('tbody',{},body)));
}
const colsU=[['Usuario','username'],['Nombre','nombre'],['Correo','email'],['Rol','rol']];
const colsC=[['Marca','marca'],['Modelo',r=>r.modelo||'Sin modelo'],['Capacidad',r=>r.almacenamiento+' GB'],['Precio',r=>moneda.format(r.precio)]];

function menu() {
  nav.replaceChildren();
  sesion.replaceChildren();
  nav.hidden=!cuenta;
  if(!cuenta)return;
  sesion.append(boton('Cerrar sesión',async()=>{await api('/salir','POST');cuenta=null;menu();login();mostrar('Sesión cerrada.');}));
  for(const [nombre,funcion] of [['Inventario',inventario],...(cuenta.rol==='admin'?[['Usuarios',usuarios]]:[]),['Reportes',reportes]]) {
    const b=boton(nombre,async()=>{mostrar();await funcion();});b.dataset.modulo=nombre;nav.append(b);
  }
}
function activo(modulo) {
  for (const b of nav.children) {
    if (b.dataset.modulo===modulo)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
}
function login() {
  limpiar('Iniciar sesión','Usa tu nombre de usuario o tu correo.',true);
  vista.append(form([{etiqueta:'Usuario o correo',nombre:'identificador',auto:'username',maxL:254},
    {etiqueta:'Contraseña',nombre:'password',tipo:'password',auto:'current-password',maxL:128}],
  'Entrar',async d=>{cuenta=await api('/login','POST',d);menu();await inventario();mostrar('Bienvenido, '+cuenta.nombre+'.');}),
  boton('Olvidé mi contraseña',recuperar));
}
function recuperar() {
  mostrar();limpiar('Recuperar contraseña','Ingresa el correo de tu cuenta para recibir un enlace de un solo uso.',true);
  vista.append(form([{etiqueta:'Correo electrónico',nombre:'email',tipo:'email',auto:'email',maxL:254}],'Enviar enlace',async d=>{
    const r=await api('/recuperar','POST',d);mostrar(r.mensaje);
  }),boton('Volver al inicio de sesión',()=>{mostrar();login();}));
}
function restablecer(token) {
  cuenta=null;menu();limpiar('Elige una contraseña nueva','Debe tener al menos 10 caracteres.',true);
  vista.append(form([{etiqueta:'Nueva contraseña',nombre:'password',tipo:'password',auto:'new-password',minL:10,maxL:128},
     {etiqueta:'Confirma la contraseña',nombre:'confirmacion',tipo:'password',auto:'new-password',minL:10,maxL:128}],'Guardar contraseña',async d=>{
    if(d.password!==d.confirmacion)throw Error('Las contraseñas no coinciden.');
    const r=await api('/restablecer','POST',{token,password:d.password});login();mostrar(r.mensaje);
  }),boton('Cancelar',login));
}
async function inventario(item=null) {
  activo('Inventario');
  const lista=await api('/celulares');
  limpiar('Inventario','Agrega, consulta, edita o elimina tus celulares.');
  const c=(nombre,etiqueta,tipo='text',opt={})=>({nombre,etiqueta,tipo,valor:item?.[nombre],...opt});
  vista.append(el('h3',{},item?'Editar celular':'Agregar celular'),
    form([c('marca','Marca','text',{maxL:60}),c('modelo','Modelo (opcional)','text',{maxL:100,opcional:true}),
      c('almacenamiento','Almacenamiento principal (GB)','number',{min:1,max:32768}),c('precio','Precio (COP, opcional)','number',{min:0,max:1000000000,opcional:true}),
      ...ficha.map(([k,etiqueta,t,min,max])=>c(k,etiqueta,t==='booleano'?'booleano':t==='numero'||t==='decimal'?'number':'text',
        t==='identificador'?{inputmode:'numeric',minL:15,maxL:15,pattern:'[0-9]{15}'}
        :t==='texto'?{maxL:100}:{min,max,step:t==='decimal'?0.01:1}))],
    item?'Guardar cambios':'Guardar celular',async d=>{
      await api('/celulares'+(item?'/'+item.id:''),item?'PUT':'POST',d);await inventario();mostrar('Celular guardado.');
    },'columnas'));
  if(item)vista.append(boton('Cancelar edición',()=>inventario()));
  vista.append(tabla(lista,colsC,f=>[boton('Ficha',()=>detalle(f)),boton('Editar',()=>inventario(f)),boton('Eliminar',async()=>{
    if(!confirm('¿Eliminar '+f.modelo+' del inventario?'))return;
    await api('/celulares/'+f.id,'DELETE');await inventario();mostrar('Celular eliminado.');
  },'peligro')]));
}
function detalle(item) {
  limpiar('Ficha del celular',item.marca+' '+item.modelo);
  const valor=(v,t)=>v==null?'Sin registrar':t==='booleano'?(v?'Sí':'No'):String(v);
  const filas=[['Almacenamiento principal (GB)',item.almacenamiento,'numero'],
    ...ficha.map(([key,nombre,tipo])=>[nombre,item[key],tipo])];
  vista.append(el('dl',{class:'ficha'},filas.map(([k,v,t])=>el('div',{},el('dt',{},k),el('dd',{},valor(v,t))))),
    el('div',{class:'botones'},boton('Editar ficha',()=>inventario(item)),boton('Volver al inventario',()=>inventario())));
}
async function usuarios(item=null) {
  activo('Usuarios');
  const lista=await api('/usuarios');
  limpiar('Usuarios','Administración de cuentas del sistema.');
  vista.append(el('h3',{},item?'Editar usuario':'Crear usuario'),
    form([{etiqueta:'Nombre completo',nombre:'nombre',maxL:100,valor:item?.nombre},
      {etiqueta:'Nombre de usuario',nombre:'username',minL:3,maxL:40,valor:item?.username},
      {etiqueta:'Correo electrónico',nombre:'email',tipo:'email',maxL:254,valor:item?.email},
      {etiqueta:item?'Nueva contraseña (opcional)':'Contraseña inicial',nombre:'password',tipo:'password',auto:'new-password',minL:10,maxL:128,opcional:Boolean(item)}],
      item?'Guardar cambios':'Crear usuario',async d=>{
        const u=await api('/usuarios'+(item?'/'+item.id:''),item?'PUT':'POST',d);
        if(u.id===cuenta.id)cuenta=u;
        await usuarios();mostrar('Usuario guardado.');
      },'columnas'));
  if(item)vista.append(boton('Cancelar edición',()=>usuarios()));
  vista.append(tabla(lista,colsU,u=>[boton('Editar',()=>usuarios(u)),...(u.rol==='admin'?[]:[boton('Eliminar',async()=>{
    if(!confirm('¿Eliminar a '+u.username+' y su inventario?'))return;
    await api('/usuarios/'+u.id,'DELETE');await usuarios();mostrar('Usuario eliminado.');
  },'peligro')])]));
}
function reportes() {
  activo('Reportes');limpiar('Reportes','Elige un reporte, escribe el filtro y consulta los resultados.');
  const opciones=[
    ['Celulares por marca','/reportes/celulares/marca',[{nombre:'marca',etiqueta:'Marca exacta',maxL:60}],colsC],
    ['Celulares por rango de RAM','/reportes/celulares/ram',[{nombre:'min',etiqueta:'RAM mínima (GB)',tipo:'number',min:0.25,max:128,step:0.01},{nombre:'max',etiqueta:'RAM máxima (GB)',tipo:'number',min:0.25,max:128,step:0.01}],[...colsC,['RAM (GB)','ram']]],
    ...(cuenta.rol==='admin'?[
      ['Usuarios por nombre','/reportes/usuarios/nombre',[{nombre:'nombre',etiqueta:'Nombre o fragmento',maxL:100}],colsU],
      ['Usuarios por dominio de correo','/reportes/usuarios/dominio',[{nombre:'dominio',etiqueta:'Dominio (sin @)',placeholder:'correo.edu.co',maxL:253}],colsU],
    ]:[])
  ];
  const sel=el('select',{name:'reporte'},opciones.map(([n],i)=>el('option',{value:i},n)));
  const cont=el('div',{}), resultados=el('div',{'aria-live':'polite'});
  function cambia(){
    const [titulo,ruta,campos,cols]=opciones[Number(sel.value)];
    resultados.replaceChildren();
    const f=form(campos,'Generar reporte',async d=>{
      const r=await api(ruta+'?'+new URLSearchParams(d));
      if(!cont.contains(f))return;
      resultados.replaceChildren(el('h3',{},titulo),el('p',{class:'muted'},'Registros encontrados: '+r.total),tabla(r.filas,cols));
    },'columnas');
    cont.replaceChildren(f);
  }
  vista.append(el('label',{class:'formulario'},'Tipo de reporte',sel),cont,resultados);
  sel.addEventListener('change',cambia);cambia();
}
const token = new URLSearchParams(location.hash.slice(1)).get('restablecer');
if (token) {
  history.replaceState(null,'',location.pathname);
  restablecer(token);
} else {
  limpiar('Cargando…');
  operar(async()=>{
    try{ cuenta=apiMovil?null:await api('/sesion'); }catch(e){ if(e.status!==401){menu();login();throw e;} }
    menu();
    if(cuenta)await inventario();else login();
  });
}
