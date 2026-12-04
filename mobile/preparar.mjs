import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';

const api = new URL(process.env.API_URL || 'http://10.0.2.2:3000');
const dev = api.protocol==='http:' && ['10.0.2.2','localhost','127.0.0.1'].includes(api.hostname);
if ((!dev && api.protocol!=='https:') || api.username || api.password || api.pathname!=='/' || api.search || api.hash)
  throw Error('API_URL debe indicar un origen HTTPS sin rutas. HTTP solo se admite para el emulador en desarrollo.');
if(!/^https?:\/\/[a-z0-9.:-]+$/i.test(api.origin)) throw Error('Origen inválido.');
const origen=api.origin;
const base = new URL('./www/', import.meta.url);
await mkdir(base,{recursive:true});
for (const nombre of ['estilos.css','interfaz.js','ficha.js']) await copyFile(new URL('../public/'+nombre, import.meta.url),new URL(nombre,base));
const h = await readFile(new URL('../public/index.html', import.meta.url),'utf8');
const csp="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src "+origen+"; object-src 'none'; base-uri 'none'; form-action 'none'";
await writeFile(new URL('index.html',base),h.replace('</head>',`<meta http-equiv="Content-Security-Policy" content="${csp}"><script src="cordova.js"></script><script src="configuracion-app.js"></script>\n</head>`));
await writeFile(new URL('configuracion-app.js',base),'globalThis.GESTOR_CORDOVA_API = '+JSON.stringify(origen)+';\n');
await writeFile(new URL('./config.xml',import.meta.url),`<?xml version="1.0" encoding="utf-8"?>
<widget id="co.edu.udec.gestorcelulares.corte4" version="1.1.0" xmlns="http://www.w3.org/ns/widgets" xmlns:cdv="http://cordova.apache.org/ns/1.0" xmlns:android="http://schemas.android.com/apk/res/android">
    <name>Gestor de Celulares</name>
    <description>Desarrollo de Apps · Corte 4 · Ejercicio 11</description>
    <content src="index.html" />
    <access origin="${origen}" />
    <preference name="scheme" value="${dev?'http':'https'}" />
    <preference name="hostname" value="app.gestorcelulares.local" />
    <preference name="android-minSdkVersion" value="24" />
    ${dev?`<platform name="android">
        <edit-config file="app/src/main/AndroidManifest.xml" mode="merge" target="/manifest/application">
            <application android:usesCleartextTraffic="true" />
        </edit-config>
    </platform>`:''}
</widget>
`);
console.log('Cordova preparado para '+origen+'; MOBILE_ORIGIN='+(dev?'http':'https')+'://app.gestorcelulares.local.');
