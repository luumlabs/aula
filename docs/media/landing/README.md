# Portada de Aula en GitHub

Los README abren con el arco en acuarela y el recorrido en vídeo. Después muestran tres actividades de la app. Cada GIF tiene una alternativa fija
para movimiento reducido. Las tomas usan perfiles temporales sin credenciales, el curso de trigonometría de
ejemplo y la IA simulada de las pruebas. El contenido del curso está en inglés en ambos idiomas.

| Archivo | Qué muestra |
| --- | --- |
| `tour-*.jpg` | Portadas en inglés y español de la sesión de estudio de cuarenta minutos. |
| `arch.gif` | Poses de la lámina de la marca que usa el chat. |
| `solar-*.gif` | Todas las escenas del reproductor a 8 fps. La duración depende del texto del idioma. |
| `recall-*.gif` | Un intento con dos pasos intercambiados y el regreso a la escena del panel. |
| `intuition-*.gif` | Un trazo casi recto, la curva del modelo y la comparación en la mayor diferencia. |
| `../demo/aula-*.mp4` | Vídeos H.264 de 1280 × 720, sin audio, con las actividades y el curso. |
| `../social-preview.png` | Portada de 1280 × 640 para GitHub y la web, con el arco y el nombre en el cuadrado central. |

## Compartir Aula

Usa [la web en español](https://luumlabs.github.io/aula/es.html), [la web en inglés](https://luumlabs.github.io/aula/)
o [el repositorio](https://github.com/luumlabs/aula). En el reproductor, **Copiar enlace de Aula** conserva
el idioma y el capítulo o dispositivo elegido. Para compartir todas las descargas con la portada de Aula, usa
[Releases](https://github.com/luumlabs/aula/releases). La ruta `/releases/latest` redirige a una versión concreta,
donde GitHub genera su propia tarjeta con el avatar del autor.

Al cambiar el dibujo, comprueba también el recorte cuadrado. El generador de Pages publica una URL nueva según
el contenido del PNG y mantiene `share.png` para enlaces antiguos. Publica la web y sube la misma imagen por
separado en **Settings → General → Social preview**. Comprueba el archivo que anuncia GitHub con
`gh repo view luumlabs/aula --json openGraphImageUrl`.

## Recorrido con capítulos

[GitHub Pages](https://luumlabs.github.io/aula/) sirve el recorrido narrado y los seis cortes de 27 segundos
para Mac, iPhone y iPad. La rama `gh-pages` conserva las copias para reproducción y las portadas en `clips/`.
Las dos demos cortas incrustadas en los README siguen en `docs/media/demo/`. El MP4 de 1080p y el SRT en inglés
se descargan desde la [versión 0.3.2](https://github.com/luumlabs/aula/releases/tag/v0.3.2).

Para actualizar los textos, los capítulos o los subtítulos sin volver a codificar los vídeos, ejecuta desde la
raíz del repositorio con las dependencias instaladas:

```bash
git fetch origin gh-pages
dest=$(mktemp -d)
git archive origin/gh-pages clips | tar -xf - -C "$dest"
node scripts/dev/tour-pages.mjs "$dest"
node --test scripts/release-tests/tour.test.mjs
python3 -m http.server 8080 --bind 127.0.0.1 --directory "$dest"
```

Prueba `/index.html#chat`, `/es.html#iphone`, el selector de idioma y los subtítulos en los dos tamaños de pantalla.
Para publicar, actualiza la raíz de `gh-pages` con el contenido de esa carpeta, incluido `.nojekyll`.
Si cambia el montaje, sincroniza los segundos de `chapters` y las dos pistas WebVTT de `docs/media/tour/`.
La narración ya lleva texto en inglés en la imagen, por lo que las pistas opcionales se colocan arriba.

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
2. Adjunta cada MP4 en el editor de GitHub del repositorio. Copia la URL que genera para cada archivo en su
   propio renglón del README correspondiente. Así GitHub crea el reproductor en la página.
3. Carga `docs/media/social-preview.png` en **Settings → General → Social preview**.
4. Comprueba el README público en ambos idiomas, con movimiento normal y reducido, y la descarga de los vídeos.
