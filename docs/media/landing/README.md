# Portada de Aula en GitHub

Los README en inglés y español muestran la descarga, la película *The Missing Piece*, su tráiler de 30 segundos y una galería de actividades.
Las instrucciones completas están en [la guía](../../GUIDE.es.md). Cada GIF tiene una imagen fija para
quienes prefieren reducir el movimiento. Mantén cada bloque `<picture>` dentro de un `<p align="center">`
sin líneas vacías para que GitHub conserve la imagen alternativa y el enlace juntos.

Las tomas usan perfiles temporales sin credenciales, el curso de trigonometría de ejemplo y la IA simulada
de las pruebas. El contenido del curso está en inglés en ambos idiomas.
Las galerías [en inglés](../../GALLERY.md) y [en español](../../GALLERY.es.md) enlazan cada captura
a su imagen completa. Edita los títulos y las parejas de capturas en `scripts/dev/gallery-index.mjs`.

| Archivo | Qué muestra |
| --- | --- |
| `gallery/cover-*.jpg` | Portada enlazada a la última versión. |
| `gallery/demo-*.jpg` | Fotograma de la demo con botón de reproducción y duración del MP4. |
| `gallery/recording-*.gif` y sus JPG | La onda de audio de `../tour/recording.svg` enlaza a las instrucciones de transcripción. |
| `gallery/materials-*.jpg` | Capturas de «Nuevo curso» con una grabación M4A acompañada de un VTT, una imagen JPG y un PDF de ejemplo. |
| `gallery/{course,quiz,cards,exam}-*.gif` y sus JPG | Curso, cuestionario del chat, tarjetas y simulacro de examen. |
| `gallery/{day,paper,progress,memory}-*.gif` y sus JPG | Agenda y Canvas, lector y guía imprimible, errores y estadísticas, memoria por curso. |
| `gallery/{spin,plot}-*.gif` y sus JPG | Rotación de SF₆ y cambios de amplitud en la graficadora. |
| `gallery/{garden,studio}-*.gif` y sus JPG | Actividades de la web exportada por Aula. Pulsa para abrir el proyecto interactivo. |
| `gallery/screens/*.jpg` | Vistas ampliables de una sesión con seis semanas de estudio simulado. |
| `gallery/models-*.jpg` | Tamaños de descarga de Qwen4 según [Funciones](../../FEATURES.es.md#qwen4-35b-a3b). |
| `gallery/mac-*.jpg`, `gallery/iphone-*.jpg` y `gallery/ipad-*.jpg` | Fotogramas de las demos por dispositivo. |
| `lab-*.gif` | Simulación del panel solar enlazada al experimento de la web. |
| `missing-piece.jpg` y `trailer.jpg` | Carteles de la película de 2:36 y el anuncio de 30 segundos. |
| `arch.gif` | Poses de la lámina de la marca que usa el chat. |
| `solar-*.gif` | Todas las escenas del reproductor a 8 fps. La duración depende del texto del idioma. |
| `recall-*.gif` | Un intento con dos pasos intercambiados y el regreso a la escena del panel. |
| `intuition-*.gif` | Un trazo casi recto, la curva del modelo y la comparación en la mayor diferencia. |
| `../demo/aula-*.mp4` | Vídeos H.264 de 1280 × 720, sin audio, con las actividades y el curso. |
| `../social-preview.png` | Portada de 1280 × 640 para GitHub y la web, con el arco y el nombre en el cuadrado central. |

## Regenerar la galería en macOS

Desde la raíz del repositorio, con las dependencias instaladas, Chrome y las herramientas de Xcode,
ejecuta los siguientes comandos. Los clips se leen de la rama publicada sin modificar la web.

```bash
npm run build
work=$(mktemp -d)
git fetch origin gh-pages
git archive origin/gh-pages clips | tar -xf - -C "$work"
node scripts/dev/tour-pages.mjs "$work"
node scripts/dev/gallery-shots.mjs "$work"
node scripts/dev/gallery-session.mjs "$work"
xcrun swiftc -O scripts/dev/showcase.swift -o "$work/encode"
node scripts/dev/gallery.mjs "$work" "$work/encode"
node --test scripts/release-tests/tour.test.mjs
npm test -- src/shared/public-docs.test.ts
```

`gallery-labs.mjs` usa el mismo exportador de HTML que la aplicación. `tour-pages.mjs` crea
`garden-{en,es}.html` y `studio-{en,es}.html`. `gallery-extras.mjs` abre esos archivos,
mueve los controles y captura las escenas para los GIF. Publica primero las actividades
en `gh-pages` y comprueba los cuatro enlaces antes de actualizar los README de `main`.

## Compartir Aula

Usa [la web en español](https://luumlabs.github.io/aula/es.html), [la web en inglés](https://luumlabs.github.io/aula/)
o [el repositorio](https://github.com/luumlabs/aula). En el reproductor, **Copiar enlace** conserva
el idioma y el capítulo o dispositivo elegido. Para compartir todas las descargas con la portada de Aula, usa
[Releases](https://github.com/luumlabs/aula/releases). La ruta `/releases/latest` redirige a una versión concreta,
donde GitHub genera su propia tarjeta con el avatar del autor.

Al cambiar el dibujo, comprueba también el recorte cuadrado. El generador de Pages publica una URL nueva según
el contenido del PNG y mantiene `share.png` para enlaces antiguos. Publica la web y sube la misma imagen por
separado en **Settings → General → Social preview**. Comprueba el archivo que anuncia GitHub con
`gh repo view luumlabs/aula --json openGraphImageUrl`.

## Web oficial y recorrido con capítulos

El generador bilingüe es `scripts/dev/tour-pages.mjs`. Los estilos, la ilustración, el experimento solar y el reproductor
están en `docs/media/tour/`. Las capturas, las tipografías y las marcas de ambas apps se copian al publicar. La página
solo consulta a GitHub para resolver un instalador cuando el visitante lo pide. Si la consulta falla, abre la lista de
descargas de la última versión estable.

El reproductor ofrece *The Missing Piece* con diez capítulos y un tráiler independiente.
Las dos piezas tienen narración en inglés y pistas WebVTT opcionales en español e inglés.
La pista inicial coincide con el idioma de la web. Las descargas de la
[versión 0.3.11](https://github.com/luumlabs/aula/releases/tag/v0.3.11) llevan subtítulos en inglés impresos.

Mantén en `gh-pages` los MP4 de `clips/missing-piece-720.mp4` y `clips/trailer.mp4`
(H.264 Main, yuv420p, 24 fps, AAC estéreo y faststart). La copia `clips/missing-piece.mp4` de 1080p
permite continuar en el mismo punto si falla la de 720p. Cada vídeo narrado conserva sus pistas
al cambiar de pestaña para que WebKit pueda reanudar la reproducción.

Los seis cortes de 27 segundos para Mac, iPhone y iPad siguen en `clips/`. Las dos demos sin sonido
se copian desde `docs/media/demo/`. Conserva los enlaces antiguos `clips/tour.mp4` y `clips/tour-720.mp4`
para quienes compartieron el recorrido anterior.

Para actualizar los textos, los capítulos o los subtítulos sin volver a codificar los vídeos, ejecuta desde la
raíz del repositorio con las dependencias instaladas:

```bash
git fetch origin gh-pages
dest=$(mktemp -d)
git archive origin/gh-pages clips | tar -xf - -C "$dest"
node scripts/dev/tour-pages.mjs "$dest"
node --test scripts/release-tests/tour.test.mjs
npx vite preview --outDir "$dest" --host 127.0.0.1 --port 8080 --strictPort
```

En otra terminal, ejecuta `npx playwright install webkit` y después `node scripts/dev/test-tour.mjs http://127.0.0.1:8080/`.
El servidor debe responder con 206 a las solicitudes de intervalos de bytes. La prueba recorre las nueve actividades en ambos idiomas y resuelve los tres ejercicios del huerto. Prueba también `/index.html#chat`, `/es.html#iphone`, el selector de idioma y los subtítulos en los dos tamaños de pantalla.
Para publicar, actualiza la raíz de `gh-pages` con el contenido de esa carpeta, incluido `.nojekyll`.
Si cambia el montaje, sincroniza los segundos de `chapters` y las pistas WebVTT de cada corte en `docs/media/tour/`. Comprueba también `#trailer` y el regreso a la película en los dos idiomas.

## Regenerar los GIF y las demos sin sonido en macOS

Desde la raíz del repositorio, con las dependencias instaladas y las herramientas de Xcode disponibles,
usa una carpeta temporal nueva. Para rehacer solo la portada social basta con
`npx electron scripts/dev/social-preview.mjs`.

```bash
npm run build
work=$(mktemp -d)
export AULA_HIDDEN=1 AULA_NO_LOGIN_ITEM=1 AULA_NO_UPDATES=1
node scripts/readme-shots.mjs "$work/shots" home courses course learn cards exam create stats calendar tools inbox settings chat
for f in docs/media/screenshots/*-??.png; do
  if [ -f "$work/shots/${f##*/}" ]; then cp "$work/shots/${f##*/}" "$f"; fi
done
node scripts/landing-shots.mjs
node scripts/dev/showcase.mjs "$work/frames"
xcrun swiftc -O scripts/dev/showcase.swift -o "$work/encode"
npx electron scripts/dev/social-preview.mjs --tour "$work/frames" "$work/encode"
npm test -- src/shared/public-docs.test.ts
```

El montaje genera listas JSON de fotogramas en la carpeta temporal. Cada entrada indica un PNG relativo en
`file` y su duración en octavos de segundo en `ticks`. El codificador conserva las pausas para leer los rótulos.
El icono fijo se actualiza junto a los de la app con `scripts/dev/icon/build-icons.mjs`.

## Publicar las demos sin sonido

1. Revisa los recortes, los dos idiomas y el final de los dos MP4. Conserva la descarga de cada vídeo en Git.
2. Regenera las miniaturas con `gallery.mjs`. Comprueba que el botón no tape el contenido del fotograma.
3. Publica primero en GitHub Pages. `tour-pages.mjs` copia los vídeos a `clips/demo-en.mp4` y `clips/demo-es.mp4`.
   Usa esos enlaces en la miniatura y en el texto. Los adjuntos de GitHub pueden devolver 404 al abrirse directamente.
4. Comprueba la reproducción y la descarga desde ambos README públicos, con movimiento normal y reducido.
