# UTM Total: app web (PWA)

Esta carpeta es el visor como aplicación web instalable. Funciona en Android, iPhone, iPad y PC (Chrome o Edge), y sigue funcionando sin internet después de la primera apertura.

## Publicarla gratis en GitHub Pages

1. Crea una cuenta en github.com si no tienes.
2. Crea un repositorio nuevo, por ejemplo `visor-utm`, de tipo público.
3. En el repositorio, toca **Add file → Upload files** y sube todo el contenido de esta carpeta: `index.html`, `manifest.webmanifest`, `sw.js` y la carpeta `icons`.
4. Ve a **Settings → Pages**. En *Branch* elige `main` y la carpeta `/ (root)`, y guarda.
5. En uno o dos minutos la app queda en `https://TU-USUARIO.github.io/visor-utm/`.

Para actualizarla después, sube los archivos nuevos encima de los anteriores y **aumenta siempre el número `N` al inicio de `sw.js`**. Sin ese cambio, los equipos que ya tienen la app no reciben la versión nueva. Con él, aparece el aviso «Hay una versión nueva» con el botón **Actualizar**; también se puede buscar en **Menú → Versión**.

## Instalarla

- **Android (Chrome):** abre el enlace, menú ⋮ → **Instalar app** o **Agregar a la pantalla principal**.
- **iPhone o iPad (Safari):** abre el enlace, botón Compartir → **Agregar a inicio**. Tiene que ser Safari; la vista previa de Archivos o WhatsApp no ejecuta el visor.
- **PC (Chrome o Edge):** abre el enlace y toca el ícono de instalar en la barra de direcciones. En PC, una vez instalada, puedes abrir los TXT con la app desde el explorador de archivos.

## Qué guarda y dónde

- El trabajo se guarda solo en el navegador de cada dispositivo (guardado automático).
- Para pasar un proyecto a otro equipo, usa **Proyecto → Guardar proyecto (HTML o .json)**.
- Los datos de OpenStreetMap se descargan con el botón de la pestaña Datos y quedan dentro del proyecto. La app no guarda mosaicos de mapas.
