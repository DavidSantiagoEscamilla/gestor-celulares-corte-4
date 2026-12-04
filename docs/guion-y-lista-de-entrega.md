# Guion y lista de entrega | Corte 4

## Grabar (aprox. 4 a 5 minutos)

Graba la pantalla con tu cámara visible y tu propia voz. Usa cuentas y equipos de prueba. No muestres `.env`, claves SMTP ni contraseñas reales.

1. **Presentación.** «Soy [tu nombre completo]. Este es mi Corte 4 de Desarrollo de Apps, ejercicio 11: Gestor de Celulares. La aplicación Android usa Apache Cordova y guarda datos en PostgreSQL mediante una API.»
2. **Código.** Abre `db/schema.sql` y muestra `usuarios` y `celulares`, relacionando cada celular con su dueño. Abre `src/app.js` y señala las rutas de login, CRUD y reportes. En una de ellas explica cómo `$1` recibe el filtro enviado por el formulario. Muestra `src/correo.js` y menciona que el correo no contiene la contraseña.
3. **Usuarios.** Entra como administrador, crea una cuenta de prueba, revisa que aparezca en la lista y edita su nombre. En Reportes muestra búsqueda por nombre y por dominio. Elimina una segunda cuenta de prueba para demostrar la última operación.
4. **Inventario.** Entra con la cuenta de prueba. Crea dos equipos de marcas y RAM distintas, con IMEI sintéticos; consulta la tabla y edita uno. Filtra por una marca y luego por un rango que devuelva solo un celular. Elimina uno y muestra el listado actualizado.
5. **Recuperación.** Cierra sesión, solicita el enlace, abre el mensaje en el buzón de prueba o en el buzón externo configurado, cambia la contraseña e inicia sesión con la nueva. Indica si el buzón usado es local de pruebas o real.
6. **Cierre.** Abre el repositorio público y muestra el README. No digas que se desplegó o que la entrega está hecha si aún no ocurre.

## Subir por comandos Git

Crea un repositorio público vacío llamado `gestor-celulares-corte-4` desde la cuenta institucional. Si ya existe, no sobreescribas una rama de otro proyecto. Estos comandos corresponden a un repositorio nuevo:

```bash
git init -b main
git config --local user.email "CORREO_INSTITUCIONAL"
git add .gitignore .env.example README.md package.json package-lock.json compose.yaml db src public test docs mobile
# Añade apk/ si ya generaste y comprobaste el APK.
git diff --cached --stat
git commit -m "Entrega Corte 4: Gestor de Celulares"
git remote add origin URL_DEL_REPOSITORIO_INSTITUCIONAL
git push -u origin main
```

En el README reemplaza `URL_PUBLICA_DEL_REPOSITORIO` con la URL real antes del commit. No uses Upload en la web para subir el proyecto y no expongas credenciales.

## Antes de enviar

- [ ] Repositorio público, accesible sin iniciar sesión, creado desde la cuenta institucional.
- [ ] El repositorio contiene el APK de Android. Un clon nuevo funciona siguiendo el README y la app muestra dos CRUD, cuatro reportes, login y recuperación.
- [ ] Video en YouTube **no listado** o Vimeo con acceso por enlace. La rúbrica es inconsistente sobre Drive; usa YouTube o Vimeo para cumplir también el requisito del documento.
- [ ] Tutorial con tu rostro y voz propia, mostrando tanto el código como la aplicación.
- [ ] Word o PDF con código, nombre completo, correo institucional, ejercicio 11, nombre de la actividad, URL pública del repositorio y URL directa del video.
- [ ] En una ventana privada, abre ambos enlaces desde el documento final. Si alguno pide permisos, corrígelo **antes** de entregar.
