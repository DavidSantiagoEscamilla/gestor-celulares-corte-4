# Gestor de Celulares | Corte 4

Desarrollo de Apps · Universidad de Cartagena · **Ejercicio 11**. Aplicación móvil Android con **Apache Cordova**. El servidor usa Node.js, Express y PostgreSQL. También se puede abrir la interfaz desde el navegador para diagnóstico; la entrega móvil es el APK.

## Qué se puede probar

- **Login y cierre de sesión.** Acceso con nombre de usuario o correo.
- **Usuarios:** el administrador crea, lista, edita y elimina cuentas. No se exponen contraseñas. Se protege la cuenta administradora inicial; eliminar otro usuario elimina su inventario.
- **Celulares:** cada cuenta crea, consulta, edita y elimina sus propios equipos. La ficha incluye los campos del ejercicio 11: marca, IMEI, pulgadas, megapíxeles, RAM, almacenamiento principal y secundario, sistema operativo, operador, banda, Wi-Fi, Bluetooth, cámaras, marca y velocidad del procesador, NFC, huella, IR, resistencia al agua y número de SIM. Modelo y precio son opcionales. Usa IMEI sintéticos en la demostración.
- **Cuatro reportes parametrizados:** usuarios por nombre y por dominio de correo; celulares por marca y por rango de RAM. Los parámetros se suministran en la interfaz y la consulta se ejecuta en la base.
- **Recuperación por email:** el correo lleva un enlace de un solo uso que vence en 30 minutos. Al cambiar la contraseña se invalidan las sesiones anteriores.

## Instalación desde un clon

Requisitos: Git, Node.js 22.12 o posterior y npm. Docker es opcional y solo se usa en el ejemplo de buzón de pruebas.

```bash
git clone https://github.com/DavidSantiagoEscamilla/gestor-celulares-corte-4.git
cd gestor-celulares-corte-4
npm ci
cp .env.example .env
```

Edita `.env`: pon una `ADMIN_PASSWORD` propia de al menos 10 caracteres; el correo configurado en `ADMIN_EMAIL` se asocia a la cuenta inicial. No subas `.env` a Git. La cuenta se crea solo si no hay ya un administrador. El archivo `.env.example` no contiene secretos.

```bash
npm start
```

Abre **http://localhost:3000**, inicia sesión como `admin` con tu contraseña y crea dos usuarios de demostración. La base emplea un motor PostgreSQL integrado (PGlite) sin configurar otro servicio. Los datos quedan en `data/postgres` entre reinicios. También admite un servidor PostgreSQL normal mediante `DATABASE_URL`. El proceso crea las tablas la primera vez con `db/schema.sql`. Si cambias el puerto, cambia también `APP_URL` para que coincida con el origen que abres en el navegador.

## App móvil (Apache Cordova)

El paquete Android lleva la interfaz HTML, CSS y JavaScript adentro; **no abre un sitio web como pantalla inicial**. Usa el servidor para guardar el inventario, autenticar y recuperar contraseñas. La sesión de la app se mantiene en memoria y el servidor valida un token en cada consulta.

### Emulador Android

1. Sigue «Instalación desde un clon» y deja el servidor ejecutándose en el computador. Para el emulador, conserva `APP_URL=http://localhost:3000` y `MOBILE_ORIGIN=http://app.gestorcelulares.local` en `.env`.
2. Abre un dispositivo virtual de Android Studio (Android 7.0 / API 24 o posterior). Instala el [APK incluido](apk/Gestor-de-Celulares-Corte-4.apk) arrastrándolo a la ventana del emulador, o desde la raíz del repositorio con:

```bash
adb install -r apk/Gestor-de-Celulares-Corte-4.apk
```

3. Abre **Gestor de Celulares** e inicia sesión como `admin` con la contraseña que configuraste. El APK usa `http://10.0.2.2:3000` para llegar al servidor del computador.

### Compilar el APK

Instala JDK 17, Android Studio, SDK `platforms;android-36`, `build-tools;36.0.0`, `platform-tools` y Gradle. Configura `ANDROID_HOME` y `JAVA_HOME`. Consulta los [requisitos de Cordova Android](https://cordova.apache.org/docs/en/latest/guide/platforms/android/).

```bash
cd mobile
npm ci
npm run prepare:android
npx cordova platform add android@15.1.0 --nosave
npm run build:android
```

El APK de depuración se genera en `mobile/platforms/android/app/build/outputs/apk/debug/app-debug.apk` (ruta relativa a la raíz del repositorio).

### Teléfono físico o servidor en internet

Configura y arranca el mismo servidor en un origen HTTPS, con APP_URL igual a ese origen y MOBILE_ORIGIN=https://app.gestorcelulares.local. Configura SMTP real cuando debas enviar a un buzón externo. En mobile/, ejecuta API_URL=https://TU-SERVIDOR npm run prepare:android y recompila el APK. Los enlaces abren el formulario seguro del servidor; después puedes iniciar sesión en la app. El APK de emulador no está configurado para internet.

## Probar el correo

- **Buzón local:** con Docker, ejecuta `docker compose up -d correo`. Desde la app solicita recuperar la contraseña de un usuario creado para la prueba. Abre **http://localhost:8025**, abre el mensaje y sigue el enlace. El buzón captura el mensaje para la demostración; no lo envía a internet. Las credenciales SMTP externas no son necesarias para esta prueba.
- **Envío a un buzón externo:** configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y un remitente `MAIL_FROM` autorizado por el proveedor. Deja TLS activo: para el puerto 587 usa `SMTP_REQUIRE_TLS=true`; el 465 usa TLS desde la conexión. No uses el servidor de captura como servicio público. Si activas un despliegue HTTPS, usa el dominio real en `APP_URL`.
- No declares el envío externo verificado hasta que recibas el mensaje en el buzón elegido.
- **Alternativa para una demo sin dominio propio:** conecta una cuenta remitente de prueba a [EmailJS](https://www.emailjs.com/docs/user-guide/connecting-email-services/). Crea una plantilla fija de recuperación con destinatario `{{to_email}}` y enlace `{{reset_url}}`, sin copias ni seguimiento de clics. Habilita llamadas del servidor y exige clave privada en Seguridad. Configura `MAIL_PROVIDER=emailjs` y las cuatro variables de EmailJS en el servidor, nunca en Cordova o Git. El destinatario sigue saliendo de la tabla de usuarios. Usa una URL HTTPS de la propia app para que el enlace funcione en otros equipos.

## Verificación

```bash
npm test
```

La prueba automatizada inicia una base PostgreSQL integrada, un servidor HTTP y un servidor SMTP local. Comprueba autenticación, operaciones de usuarios y celulares, permisos, los cuatro reportes y el enlace único recibido por correo. También incluye el caso de contraseña anterior inválida y de invalidación de sesiones.

Para una prueba adicional de interfaz en Chromium instalado:

```bash
npm run test:browser
# Si Chromium no está en /usr/bin/chromium, usa CHROMIUM_PATH con su ruta.
```

## Estructura

| Archivo | Responsabilidad |
| --- | --- |
| `public/interfaz.js` | Pantallas, formularios y tablas del navegador. |
| `src/app.js` | Rutas, autenticación, permisos, CRUD y reportes. |
| `src/db.js` y `db/schema.sql` | Conexión, esquema y transacciones PostgreSQL. |
| `src/seguridad.js` | Hash de contraseñas, tokens y límites de intentos. |
| `src/correo.js` | Envío del enlace de restablecimiento por SMTP o EmailJS. |
| `docs/guion-y-lista-de-entrega.md` | Demostración y comprobación de la entrega. |

Las tablas del ejercicio son `usuarios` y `celulares`. Las tablas auxiliares `sesiones` y `restablecimientos` no cuentan como tablas del ejercicio. Esta entrega móvil es independiente de los cortes 2 y 3.
