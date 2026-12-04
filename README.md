# Gestor de Celulares | Corte 4

Desarrollo de Apps · Universidad de Cartagena · **Ejercicio 11**. Aplicación web escrita para Corte 4 con Node.js, Express y PostgreSQL. No requiere APK.

## Qué se puede probar

- **Login y cierre de sesión.** Acceso con nombre de usuario o correo.
- **Usuarios:** el administrador crea, lista, edita y elimina cuentas. No se exponen contraseñas. Se protege la cuenta administradora inicial; eliminar otro usuario elimina su inventario.
- **Celulares:** cada cuenta crea, consulta, edita y elimina sus propios equipos. Se registran marca, modelo, capacidad en GB y precio entero en COP.
- **Cuatro reportes parametrizados:** usuarios por nombre y por dominio de correo; celulares por marca y por rango de precio. Los parámetros se suministran en la interfaz y la consulta se ejecuta en la base.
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

## Probar el correo

- **Buzón local:** con Docker, ejecuta `docker compose up -d correo`. Desde la app solicita recuperar la contraseña de un usuario creado para la prueba. Abre **http://localhost:8025**, abre el mensaje y sigue el enlace. El buzón captura el mensaje para la demostración; no lo envía a internet. Las credenciales SMTP externas no son necesarias para esta prueba.
- **Envío a un buzón externo:** configura `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` y un remitente `MAIL_FROM` autorizado por el proveedor. Deja TLS activo: para el puerto 587 usa `SMTP_REQUIRE_TLS=true`; el 465 usa TLS desde la conexión. No uses el servidor de captura como servicio público. Si activas un despliegue HTTPS, usa el dominio real en `APP_URL`.
- No declares el envío externo verificado hasta que recibas el mensaje en el buzón elegido.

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
| `src/correo.js` | Envío SMTP del enlace de restablecimiento. |
| `docs/guion-y-lista-de-entrega.md` | Demostración y comprobación de la entrega. |

Las tablas del ejercicio son `usuarios` y `celulares`. Las tablas auxiliares `sesiones` y `restablecimientos` no cuentan como tablas del ejercicio. Esta versión web es independiente de los cortes 2 y 3.
