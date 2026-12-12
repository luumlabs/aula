# Portada de Aula en GitHub

Los README abren con el arco en acuarela y tres actividades de la app. Cada GIF tiene una alternativa fija
para movimiento reducido. Las tomas usan perfiles temporales sin credenciales, el curso de trigonometría de
ejemplo y la IA simulada de las pruebas. El contenido del curso está en inglés en ambos idiomas.

| Archivo | Qué muestra |
| --- | --- |
| `arch.gif` | Poses de la lámina de la marca que usa el chat. |
| `solar-*.gif` | Todas las escenas del reproductor a 8 fps. La duración depende del texto del idioma. |
| `recall-*.gif` | Un intento con dos pasos intercambiados y el regreso a la escena del panel. |
| `intuition-*.gif` | Un trazo casi recto, la curva del modelo y la comparación en la mayor diferencia. |
| `../demo/aula-*.mp4` | Vídeos H.264 de 1280 × 720, sin audio, con las actividades y el curso. |
| `../social-preview.png` | Portada de 1280 × 640 para compartir el enlace del repositorio. |

## Regenerar en macOS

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

## Publicar

1. Revisa los recortes, los dos idiomas y el final de los dos MP4. Conserva la descarga de cada vídeo en Git.
2. Adjunta cada MP4 en el editor de GitHub del repositorio. Copia la URL que genera para cada archivo en su
   propio renglón del README correspondiente. Así GitHub crea el reproductor en la página.
3. Carga `docs/media/social-preview.png` en **Settings → General → Social preview**.
4. Comprueba el README público en ambos idiomas, con movimiento normal y reducido, y la descarga de los vídeos.
